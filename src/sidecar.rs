//! Inverted sidecar intake (`POST /api/internal/edge-hit`): front-door Workers report edge hits asynchronously.
use serde::Deserialize;
use worker::*;

use crate::auth::{TokenScope, authenticate, policy::same_const_time};
use crate::edge_hit::build_hit;
use crate::host_guard::{HostMode, evaluate_host};
use crate::ranges::Book;
use crate::types::Hit;
use crate::{book, db_of, goal_header, limits, store, today};

#[derive(Clone, Debug, Default, Deserialize)]
pub struct SidecarHitInput {
    pub path: String,
    #[serde(default)]
    pub query: Option<String>,
    #[serde(default)]
    pub ip: Option<String>,
    #[serde(default)]
    pub user_agent: Option<String>,
    #[serde(default)]
    pub referer: Option<String>,
    #[serde(default)]
    pub host: Option<String>,
    #[serde(default)]
    pub status: Option<u16>,
    #[serde(default)]
    pub goal: Option<String>,
}

pub fn build_sidecar_hit(input: &SidecarHitInput, day: &str, range_book: &Book) -> Option<Hit> {
    if input.status.unwrap_or(200) != 200 {
        return None;
    }
    build_hit(
        day,
        &input.path,
        input.query.as_deref(),
        input.user_agent.as_deref(),
        input.ip.as_deref(),
        input.referer.as_deref(),
        input.host.as_deref(),
        range_book,
    )
}

pub async fn handle(mut req: Request, url: &Url, env: &Env, ctx: &Context) -> Result<Response> {
    if req.method() != Method::Post {
        let h = Headers::new();
        h.set("allow", "POST")?;
        return Ok(Response::empty()?.with_status(405).with_headers(h));
    }
    let secret = env.secret("SIDECAR_SECRET").map(|v| v.to_string()).or_else(|_| env.var("SIDECAR_SECRET").map(|v| v.to_string())).ok().filter(|s| !s.is_empty());
    if let Some(expected) = secret {
        let got = req.headers().get("x-kokumi-sidecar-secret").ok().flatten().unwrap_or_default();
        if !same_const_time(got.trim(), &expected) {
            return Ok(Response::from_json(&serde_json::json!({ "error": "unauthorized" }))?.with_status(401));
        }
    } else if let Err(deny) = authenticate(&req, env, ctx, "/api/internal/edge-hit", TokenScope::Write).await? {
        return Ok(deny);
    }
    let Ok(input) = req.json::<SidecarHitInput>().await else {
        return Ok(Response::from_json(&serde_json::json!({ "error": "invalid_json" }))?.with_status(400));
    };
    let canon = env.var("CANONICAL_HOST").ok().map(|v| v.to_string());
    let req_host = input.host.as_deref().or_else(|| url.host_str()).unwrap_or("");
    let hit = build_sidecar_hit(&input, &today(), book());
    let goals = input.goal.as_deref().map(goal_header::parse_goal_header).unwrap_or_default();
    if evaluate_host(canon.as_deref(), req_host, None) == HostMode::NonCanonicalDryRun {
        let h = Headers::new();
        h.set("x-kokumi-dry-run", "true")?;
        return Ok(Response::from_json(&serde_json::json!({
            "dry_run": true,
            "would_record": { "hit": hit.as_ref().map(|x| (&x.path, x.audience.name())), "goals": goals }
        }))?.with_headers(h));
    }
    if !goals.is_empty() {
        goal_header::record_server_goals(env, ctx, &input.path, goals);
    }
    if let Some(h) = hit && let Ok(db) = db_of(env) {
        ctx.wait_until(async move {
            if let Err(e) = store::record(&db, &h).await {
                limits::note_write_failure(&e.to_string());
                console_error!("kokumi: dropped sidecar hit ({}): {e}", h.path);
            }
        });
    }
    Ok(Response::empty()?.with_status(204))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::types::{Audience, PageKind};

    #[test]
    fn builds_verified_agent_and_skips_non_200() {
        let hit = build_sidecar_hit(&SidecarHitInput {
            path: "/privacy.md".into(), query: Some("utm_source=chatgpt.com".into()),
            ip: Some("132.196.86.1".into()), user_agent: Some("GPTBot/1.0".into()),
            referer: Some("https://timelessphoto.ca/contact".into()), host: Some("timelessphoto.ca".into()),
            status: Some(200), goal: None,
        }, "2026-12-02", &Book::build()).unwrap();
        assert_eq!(hit.kind, PageKind::MarkdownTwin);
        assert_eq!(hit.audience, Audience::VerifiedAgent);
        assert_eq!(hit.ref_tag, "chatgpt-com");
        assert!(build_sidecar_hit(&SidecarHitInput { path: "/ok".into(), status: Some(404), ..Default::default() }, "2026-12-02", &Book::build()).is_none());
    }
}
