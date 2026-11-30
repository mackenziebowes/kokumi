//! /api/v1/internal: which page of this site sent people to which.
use crate::days::day_before;
use crate::s;
use worker::*;

pub(super) async fn report(db: &D1Database, q: &impl Fn(&str) -> Option<String>) -> Result<Response> {
    // ?days=N: which page of this site sent people to which, a row per day (Vancouver days), page and source page.
    let days: i64 = q("days").and_then(|v| v.parse().ok()).unwrap_or(7).clamp(1, 365);
    let from = day_before(days - 1);
    let rows = db
        .prepare("SELECT day, path, from_path, n FROM internal_hits WHERE day >= ?1 ORDER BY day DESC, n DESC LIMIT 50000")
        .bind(&[s(&from)])?.all().await?.results::<serde_json::Value>()?;
    let truncated = rows.len() == 50_000;
    Response::from_json(&serde_json::json!({ "from": from, "truncated": truncated, "internal": rows, "note": "a counted page request whose Referer was another page of this site: the page it came from, no query, no person" }))
}
