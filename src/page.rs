//! Page script beacons (/api/hit, /api/engaged, /api/events).
pub(crate) mod campaign_store;
pub(crate) mod cors;
mod store;

use crate::host_guard::{HostMode, host_mode};
use crate::types::*;
use crate::{classify, db_of, dry_run, own_host, s};
use cors::cors_headers;
use worker::wasm_bindgen::JsValue;
use worker::*;

pub(crate) fn visitor_of(req: &Request, salt: &str, day: &str, raw_ip_opt_in: bool) -> Visitor {
    let cf = worker::js_sys::Reflect::get(req.inner(), &s("cf")).unwrap_or(JsValue::UNDEFINED);
    let text_of = |k: &str| {
        worker::js_sys::Reflect::get(&cf, &s(k))
            .ok()
            .filter(|v| !v.is_undefined() && !v.is_null())
            .and_then(|v| v.as_string())
            .unwrap_or_default()
    };
    let geo = Geo { country: text_of("country"), region: text_of("region"), city: text_of("city") };
    let ip = req.headers().get("cf-connecting-ip").ok().flatten().unwrap_or_default();
    let ua = req.headers().get("user-agent").ok().flatten().unwrap_or_default();
    let key = crate::privacy::daily_visitor_key(salt, day, &ip, &ua);
    let raw_ip = if raw_ip_opt_in && !ip.is_empty() { Some(ip) } else { None };
    Visitor { key, raw_ip, geo }
}

fn text(v: &serde_json::Value, k: &str, max: usize) -> String {
    v[k].as_str().unwrap_or("").chars().take(max).collect()
}

fn parse_components(body: &serde_json::Value, view: String) -> Option<PageEvent> {
    let path = text(body, "path", 200);
    let arr = body["events"].as_array()?;
    let events: Vec<ComponentEvent> = arr.iter().take(300).filter_map(|e| {
        let ms = e["ms"].as_u64().unwrap_or(0).min(86_400_000) as u32;
        Some(ComponentEvent {
            component: text(e, "c", 160),
            area: text(e, "a", 20),
            section: text(e, "s", 100),
            interaction: Interaction::parse(e["k"].as_str()?, ms)?,
            n: e["n"].as_u64().unwrap_or(1).min(1000) as u32,
        })
    }).filter(|e| !e.component.is_empty() && (e.n > 0 || e.interaction.parts().1 > 0)).collect();
    if events.is_empty() || view.is_empty() { None } else { Some(PageEvent::Components { view, path, events }) }
}

fn parse_event(route: &str, body: &serde_json::Value, own: &str) -> Option<PageEvent> {
    let view = text(body, "view", 40);
    match route {
        "/api/hit" => {
            let raw = body["path"].as_str().filter(|p| p.starts_with('/'))?;
            Some(PageEvent::Viewed {
                view,
                path: raw.split(['?', '#']).next().unwrap_or("").chars().take(200).collect(),
                ref_tag: classify::ref_tag(body["ref"].as_str().unwrap_or("")),
                referrer_host: classify::referrer_host(body["referrer"].as_str().unwrap_or(""), &[own]),
                screen: text(body, "screen", 10),
                language: text(body, "language", 5),
                device: Device::parse(&body["device"]),
                post: PostRecord::from_beacon(body),
                campaign: CampaignBeacon::from_beacon(body),
            })
        }
        "/api/engaged" => Some(PageEvent::Engaged {
            view,
            visible_ms: body["visible_ms"].as_u64().unwrap_or(0).min(86_400_000) as u32,
            deepest_scroll: body["deepest_scroll"].as_u64().unwrap_or(0).min(100) as u8,
        }),
        _ => parse_components(body, view),
    }
}

/// The page script's three reports (/api/hit, /api/engaged, /api/events).
pub async fn page_event(mut req: Request, env: &Env, route: &str) -> Result<Response> {
    let cors = cors_headers(&req, env)?;
    if req.method() == Method::Options {
        return Ok(Response::empty()?.with_status(204).with_headers(cors));
    }
    if req.method() != Method::Post {
        let h = Headers::new();
        h.set("allow", "POST, OPTIONS")?;
        return Ok(Response::empty()?.with_status(405).with_headers(h));
    }
    let url = req.url().ok();
    let mode = url.as_ref().map(|u| host_mode(env, &req, u)).unwrap_or(HostMode::Live);
    let own = url.as_ref().map(own_host).unwrap_or_default();
    let salt = env.secret("VISITOR_SALT").map(|s| s.to_string()).unwrap_or_default();
    let cfg = crate::privacy::config_from_env(env);
    let visitor = visitor_of(&req, &salt, &crate::today(), cfg.raw_ip_opt_in);
    let body: serde_json::Value = req.json().await.unwrap_or(serde_json::Value::Null);
    let parsed = parse_event(route, &body, &own);
    if mode == HostMode::NonCanonicalDryRun {
        let _ = cors.set("x-kokumi-dry-run", "true");
        let report = dry_run::beacon_report(route, &body, parsed.as_ref());
        return Ok(Response::from_json(&report)?.with_status(200).with_headers(cors));
    }
    let Some(event) = parsed else {
        return Ok(Response::empty()?.with_status(204).with_headers(cors));
    };
    store::store_page_event(&db_of(env)?, &event, &visitor).await?;
    Ok(Response::empty()?.with_status(204).with_headers(cors))
}
