//! Cloudflare Tail Worker consumer: records edge AI reads and x-kokumi-goal headers out-of-band.
use std::collections::HashMap;

use serde::Deserialize;
use worker::wasm_bindgen::JsValue;
use worker::*;

use crate::edge_hit::build_hit;
use crate::host_guard::{HostMode, evaluate_host};
use crate::ranges::Book;
use crate::types::Hit;
use crate::{book, db_of, goal_header, limits, store, today};

#[derive(Clone, Debug, Default, Deserialize)]
pub struct TailRequest {
    #[serde(default)]
    pub url: String,
    #[serde(default)]
    pub method: String,
    #[serde(default)]
    pub headers: HashMap<String, String>,
}

#[derive(Clone, Debug, Default, Deserialize)]
pub struct TailResponse {
    #[serde(default)]
    pub status: u16,
    #[serde(default)]
    pub headers: HashMap<String, String>,
}

#[derive(Clone, Debug, Default, Deserialize)]
pub struct TailFetchEvent {
    #[serde(default)]
    pub request: Option<TailRequest>,
    #[serde(default)]
    pub response: Option<TailResponse>,
}

#[derive(Clone, Debug, Default, Deserialize)]
pub struct TailEventItem {
    #[serde(default)]
    pub event: Option<TailFetchEvent>,
}

pub fn is_kokumi_route(path: &str) -> bool {
    matches!(path, "/visit.js" | "/api/hit" | "/api/engaged" | "/api/events" | "/api/lead")
        || path.starts_with("/api/v1/")
        || path.starts_with("/api/internal/")
        || path == "/go"
        || path.starts_with("/go/")
}

fn header_ci<'a>(headers: &'a HashMap<String, String>, name: &str) -> Option<&'a str> {
    headers.iter().find(|(k, _)| k.eq_ignore_ascii_case(name)).map(|(_, v)| v.as_str())
}

pub fn extract_tail(
    item: &TailEventItem,
    day: &str,
    range_book: &Book,
    canonical_host: Option<&str>,
) -> (Option<Hit>, Option<(String, Vec<String>)>) {
    let Some(ev) = item.event.as_ref() else { return (None, None) };
    let Some(req) = ev.request.as_ref() else { return (None, None) };
    let Ok(url) = Url::parse(&req.url) else { return (None, None) };
    let path: String = url.path().chars().take(200).collect();
    if is_kokumi_route(&path) {
        return (None, None);
    }
    let req_host = url.host_str().unwrap_or("");
    if evaluate_host(canonical_host, req_host, None) == HostMode::NonCanonicalDryRun {
        return (None, None);
    }
    let goals = ev
        .response
        .as_ref()
        .and_then(|r| header_ci(&r.headers, "x-kokumi-goal"))
        .map(goal_header::parse_goal_header)
        .unwrap_or_default();
    let goal_entry = if goals.is_empty() { None } else { Some((path.clone(), goals)) };
    let status = ev.response.as_ref().map(|r| r.status).unwrap_or(0);
    if !req.method.eq_ignore_ascii_case("GET") || status != 200 {
        return (None, goal_entry);
    }
    let hit = build_hit(
        day,
        &path,
        url.query(),
        header_ci(&req.headers, "user-agent"),
        header_ci(&req.headers, "cf-connecting-ip"),
        header_ci(&req.headers, "referer"),
        Some(req_host),
        range_book,
    );
    (hit, goal_entry)
}

pub fn handle(events: JsValue, env: &Env, ctx: &Context) {
    let Ok(raw_js) = worker::js_sys::JSON::stringify(&events) else { return };
    let Some(json_str) = raw_js.as_string() else { return };
    let Ok(items) = serde_json::from_str::<Vec<TailEventItem>>(&json_str) else { return };
    let Ok(db) = db_of(env) else { return };
    let canon = env.var("CANONICAL_HOST").ok().map(|v| v.to_string());
    let day = today();
    let at_ms = Date::now().as_millis();
    let mut hits = Vec::new();
    let mut goals = Vec::new();
    for item in &items {
        let (h, g) = extract_tail(item, &day, book(), canon.as_deref());
        if let Some(hit) = h { hits.push(hit); }
        if let Some(goal) = g { goals.push(goal); }
    }
    if hits.is_empty() && goals.is_empty() {
        return;
    }
    ctx.wait_until(async move {
        for h in hits {
            if let Err(e) = store::record(&db, &h).await {
                limits::note_write_failure(&e.to_string());
                console_error!("kokumi: dropped tail hit ({}): {e}", h.path);
            }
        }
        for (idx, (path, g)) in goals.into_iter().enumerate() {
            goal_header::write_server_goals(&db, &day, &path, at_ms + idx as u64, &g).await;
        }
    });
}

#[cfg(test)]
#[path = "tail_test.rs"]
mod tests;
