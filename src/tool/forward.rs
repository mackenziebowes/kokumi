//! Passing a call to its tool and reading what the tool reports in `x-tool-outcome`.
use super::*;

/// What a tool reports about one call. Values are the tool's own words, kept short.
#[derive(Deserialize, Default)]
pub(super) struct Reported {
    #[serde(default)]
    pub(super) input: String,
    #[serde(default)]
    pub(super) outcome: String,
    #[serde(default)]
    pub(super) verdict: String,
    #[serde(default)]
    pub(super) turnstile: String,
}

pub(super) fn short(v: &str, max: usize) -> String {
    v.chars().take(max).collect()
}

fn json(status: u16, message: &str) -> Result<Response> {
    Ok(Response::from_json(&serde_json::json!({ "error": message }))?.with_status(status))
}

pub async fn forward(req: Request, env: &Env, ctx: &Context, tool: usize) -> Result<Response> {
    let tool = &TOOLS[tool];
    if req.method() != Method::Post {
        let h = Headers::new();
        h.set("allow", "POST")?;
        return Ok(Response::empty()?.with_status(405).with_headers(h));
    }
    let salt = env.secret("VISITOR_SALT").map(|s| s.to_string()).unwrap_or_default();
    let visitor = page::visitor_of(&req, &salt, &today(), false);
    let ua = req.headers().get("user-agent").ok().flatten();
    let ip_text = req.headers().get("cf-connecting-ip").ok().flatten();
    let caller = classify::caller(crate::book(), ua.as_deref(), ip_text.as_deref().and_then(|v| v.parse::<IpAddr>().ok()));
    let (operator, product) = match &caller {
        Caller::Agent { operator, product, .. } => (operator.name().to_string(), product.name().to_string()),
        _ => (String::new(), String::new()),
    };
    let audience = classify::audience(&caller);
    let event = |r: Reported| ToolEvent { day: today(), at: Date::now().as_millis(), tool: tool.name.to_string(), reported: r, audience, operator: operator.clone(), product: product.clone(), visitor: visitor.clone() };

    let limited = match env.rate_limiter("TOOL_LIMIT") {
        Ok(limiter) => !limiter.limit(ip_text.clone().unwrap_or_else(|| "none".into())).await.map(|o| o.success).unwrap_or(true),
        Err(_) => false,
    };
    if limited {
        record(env, ctx, event(Reported { outcome: "rate_limited".into(), verdict: "none".into(), turnstile: "absent".into(), ..Default::default() }));
        return json(429, "Too many checks from this address. Wait a minute and try again.");
    }

    let Ok(service) = env.service(tool.binding) else {
        record(env, ctx, event(Reported { outcome: "worker_missing".into(), verdict: "none".into(), turnstile: "absent".into(), ..Default::default() }));
        return json(503, "The check is unavailable. Try again later.");
    };
    let mut res = match service.fetch_request(req).await {
        Ok(r) => r,
        Err(e) => {
            console_error!("kokumi: {} failed: {e}", tool.name);
            record(env, ctx, event(Reported { outcome: "worker_error".into(), verdict: "none".into(), turnstile: "absent".into(), ..Default::default() }));
            return json(502, "The check is unavailable. Try again later.");
        }
    };
    let reported: Reported = res.headers().get("x-tool-outcome").ok().flatten().and_then(|v| serde_json::from_str(&v).ok()).unwrap_or_else(|| Reported { outcome: "no_report".into(), ..Default::default() });
    record(env, ctx, event(reported));

    // the same answer without the internal header
    let status = res.status_code();
    let kept = ["content-type", "cache-control"];
    let headers = Headers::new();
    for k in kept {
        if let Some(v) = res.headers().get(k).ok().flatten() {
            headers.set(k, &v)?;
        }
    }
    Ok(Response::from_bytes(res.bytes().await?)?.with_status(status).with_headers(headers))
}
