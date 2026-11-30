//! /api/v1/links: what each view did with links to pages of this site.
use super::one_day_of;
use crate::s;
use worker::*;

pub(super) async fn report(db: &D1Database, q: &impl Fn(&str) -> Option<String>) -> Result<Response> {
    // ?day=YYYY-MM-DD (required): what each view did with links to pages of this site, one row per view,
    // component and area, so a reader can tell a click from a crawler's and a nav link from one in the text (#4322).
    // Nothing new is collected: these are the component_events rows, with the view id kept.
    let one_day = match one_day_of(q("day")) { Ok(d) => d, Err(bad) => return Ok(bad) };
    if one_day.is_empty() {
        return Response::error("day must be YYYY-MM-DD", 400);
    }
    let rows = db
        .prepare("SELECT view, path, component, area, kind, n FROM component_events WHERE day = ?1 AND component LIKE 'link:/%' ORDER BY view, component, area, kind LIMIT 50000")
        .bind(&[s(&one_day)])?.all().await?.results::<serde_json::Value>()?;
    let truncated = rows.len() == 50_000;
    Response::from_json(&serde_json::json!({ "day": one_day, "truncated": truncated, "links": rows, "note": "component events whose component is link:/<path>: the page the link was on (path), where on it (area), seen or clicked, and how many times, one row per view" }))
}
