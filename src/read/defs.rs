//! GET /api/v1/markers and GET /api/v1/campaign-links. Definitions only, no visitor keys.
use worker::*;

pub(super) async fn markers(db: &D1Database) -> Result<Response> {
    let rows = db.prepare("SELECT id, note, path, at FROM change_markers ORDER BY at DESC LIMIT 200").all().await?.results::<serde_json::Value>()?;
    Response::from_json(&serde_json::json!({ "markers": rows }))
}

pub(super) async fn campaign_links(db: &D1Database) -> Result<Response> {
    let rows = db.prepare("SELECT channel, slug, target_path, utm_source, utm_medium, utm_campaign, utm_content, utm_term, status, created_at FROM campaign_links ORDER BY created_at DESC LIMIT 200").all().await?.results::<serde_json::Value>()?;
    Response::from_json(&serde_json::json!({ "links": rows, "note": "Link definitions. Traffic counts stay on GET /api/v1/campaigns." }))
}
