//! Kokumi: edge analytics + static/upstream site server.
mod auth;
mod classify;
mod days;
mod dry_run;
mod edge_hit;
mod go;
mod goal_header;
mod host_guard;
mod lead;
mod limits;
mod loopm;
mod page;
mod privacy;
mod ranges;
mod read;
mod byte_range;
mod serve;
mod sidecar;
mod store;
mod tail;
mod tool;
mod types;
mod write;

use std::sync::OnceLock;
use days::day_before;
use host_guard::HostMode;
use read::read_api;
use store::record;
use types::*;
use worker::wasm_bindgen::{JsValue, prelude::wasm_bindgen};
use worker::*;

// Same-site clicks strip www.; cross-site links remain referrals.
pub(crate) fn own_host(url: &Url) -> String {
    let h = url.host_str().unwrap_or("").to_ascii_lowercase();
    h.strip_prefix("www.").unwrap_or(&h).to_string()
}

pub(crate) fn book() -> &'static ranges::Book {
    static BOOK: OnceLock<ranges::Book> = OnceLock::new();
    BOOK.get_or_init(ranges::Book::build)
}

pub(crate) fn today() -> String {
    day_before(0)
}

/// The D1 binding is DB here; the live site's config calls it VISITS, so either works.
pub(crate) fn db_of(env: &Env) -> Result<D1Database> {
    env.d1("DB").or_else(|_| env.d1("VISITS"))
}

pub(crate) fn s(v: &str) -> JsValue {
    JsValue::from_str(v)
}

fn hit_of(req: &Request, url: &Url) -> Option<Hit> {
    if req.method() != Method::Get {
        return None;
    }
    let ua = req.headers().get("user-agent").ok().flatten();
    let ip = req.headers().get("cf-connecting-ip").ok().flatten();
    let referer = req.headers().get("referer").ok().flatten();
    edge_hit::build_hit(
        &today(),
        url.path(),
        url.query(),
        ua.as_deref(),
        ip.as_deref(),
        referer.as_deref(),
        url.host_str(),
        book(),
    )
}

#[event(fetch)]
pub async fn fetch(req: Request, env: Env, ctx: Context) -> Result<Response> {
    let url = req.url()?;
    let path = url.path().to_string();
    if path == "/visit.js" && req.method() == Method::Get {
        let h = Headers::new();
        h.set("content-type", "application/javascript; charset=utf-8")?;
        h.set("cache-control", "public, max-age=3600")?;
        return Ok(Response::ok(include_str!("../assets/visit.js"))?.with_headers(h));
    }
    if matches!(path.as_str(), "/api/hit" | "/api/engaged" | "/api/events") {
        return page::page_event(req, &env, &path).await;
    }
    if path == "/api/internal/edge-hit" {
        return sidecar::handle(req, &url, &env, &ctx).await;
    }
    if path == "/api/lead" {
        return lead::submit(req, &env).await;
    }
    if let Some(tool) = tool::route_of(&path) {
        return tool::forward(req, &env, &ctx, tool).await;
    }
    if path.starts_with("/api/v1/") {
        return match req.method() {
            Method::Post => write::write_api(req, &url, &env, &ctx).await,
            _ => read_api(&req, &url, &env, &ctx).await,
        };
    }
    if let Some(resp) = go::try_redirect(&req, &env, &ctx, &path).await? {
        return Ok(resp);
    }
    let mode = host_guard::host_mode(&env, &req, &url);
    let hit = hit_of(&req, &url);
    let resp = serve::forward(req, &env, &path).await?;
    let (mut resp, server_goals) = goal_header::strip_goal_header(resp).await?;
    if mode == HostMode::NonCanonicalDryRun {
        let _ = resp.headers_mut().set("x-kokumi-dry-run", "skipped-non-canonical");
        return Ok(resp);
    }
    if !server_goals.is_empty() {
        goal_header::record_server_goals(&env, &ctx, &path, server_goals);
    }
    if let Some(hit) = hit
        && resp.status_code() == 200
        && let Ok(db) = db_of(&env)
    {
        ctx.wait_until(async move {
            if let Err(e) = record(&db, &hit).await {
                limits::note_write_failure(&e.to_string());
                console_error!("kokumi: dropped a hit ({}): {e}", hit.path);
            }
        });
    }
    Ok(resp)
}

#[wasm_bindgen(js_name = "tail")]
pub async fn tail(events: JsValue, env: Env, ctx: worker::worker_sys::Context) {
    tail::handle(events, &env, &Context::new(ctx));
}
