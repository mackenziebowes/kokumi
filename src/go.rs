#[path = "go_pure.rs"]
mod pure;

use std::net::IpAddr;

use serde::Deserialize;
use worker::wasm_bindgen::JsValue;
use worker::*;

use crate::classify::{caller, classify_redirect_caller};
use crate::types::{AgentIdentity, Caller, normalize_utm_value, parse_allowed_origins, validate_redirect_target};
use crate::{book, db_of, limits, s, today};
use pure::{bucket_deltas, build_redirect_location, parse_go_segments};

#[derive(Deserialize)]
struct LinkRow {
    target_path: String,
    utm_source: String,
    utm_medium: String,
    utm_campaign: String,
    utm_content: String,
}

pub(crate) async fn try_redirect(req: &Request, env: &Env, ctx: &Context, path: &str) -> Result<Option<Response>> {
    if req.method() != Method::Get {
        return Ok(None);
    }
    let Some((channel, slug)) = parse_go_segments(path) else {
        return Ok(None);
    };
    let db = db_of(env)?;
    let row = match db
        .prepare(
            "SELECT target_path, utm_source, utm_medium, utm_campaign, utm_content \
             FROM campaign_links WHERE channel = ?1 AND slug = ?2 AND status = 'active' LIMIT 1",
        )
        .bind(&[s(&channel), s(&slug)])?
        .first::<LinkRow>(None)
        .await
    {
        Ok(Some(row)) => row,
        Ok(None) | Err(_) => return Ok(None),
    };

    let raw_origins = env.var("ALLOWED_ORIGINS").ok().map(|v| v.to_string()).unwrap_or_default();
    let owned_origins = parse_allowed_origins(&raw_origins);
    let origin_refs: Vec<&str> = owned_origins.iter().map(String::as_str).collect();
    let target = match validate_redirect_target(&row.target_path, &origin_refs) {
        Ok(t) => t,
        Err(msg) => return Ok(Some(Response::error(msg, 400)?)),
    };

    let ua = req.headers().get("user-agent").ok().flatten();
    let ip: Option<IpAddr> = req.headers().get("cf-connecting-ip").ok().flatten().and_then(|v| v.parse().ok());
    let verified_agent = matches!(
        caller(book(), ua.as_deref(), ip),
        Caller::Agent { identity: AgentIdentity::Verified(_), .. }
    );
    let (edge_delta, preview_delta) = bucket_deltas(classify_redirect_caller(ua.as_deref(), verified_agent));

    if edge_delta > 0 || preview_delta > 0 {
        let day = today();
        let hit_path = target.bare_pathname();
        let link_key = format!("{channel}/{slug}");
        let (src, med, cmp, cnt) = (
            normalize_utm_value(&row.utm_source),
            normalize_utm_value(&row.utm_medium),
            normalize_utm_value(&row.utm_campaign),
            normalize_utm_value(&row.utm_content),
        );
        ctx.wait_until(async move {
            let q = db.prepare(
                "INSERT INTO campaign_hits \
                 (day, path, link_key, utm_source, utm_medium, utm_campaign, utm_content, edge_clicks, preview_bots, beacon_visits) \
                 VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,0) \
                 ON CONFLICT (day, path, link_key, utm_source, utm_medium, utm_campaign, utm_content) \
                 DO UPDATE SET edge_clicks = edge_clicks + excluded.edge_clicks, preview_bots = preview_bots + excluded.preview_bots",
            );
            let res = match q.bind(&[
                s(&day), s(&hit_path), s(&link_key), s(&src), s(&med), s(&cmp), s(&cnt),
                JsValue::from_f64(edge_delta as f64), JsValue::from_f64(preview_delta as f64),
            ]) {
                Ok(stmt) => stmt.run().await,
                Err(e) => Err(e),
            };
            if let Err(e) = res {
                limits::note_write_failure(&e.to_string());
                console_error!("kokumi: dropped campaign hit ({link_key}): {e}");
            }
        });
    }

    let h = Headers::new();
    h.set("location", &build_redirect_location(&target, &channel, &slug))?;
    h.set("cache-control", "no-store, private")?;
    h.set("x-robots-tag", "noindex")?;
    Ok(Some(Response::empty()?.with_status(302).with_headers(h)))
}
