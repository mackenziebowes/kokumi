//! /api/v1/views: one row per page view whose script ran.
use super::one_day_of;
use crate::days::day_before;
use crate::s;
use worker::*;

pub(super) async fn report(db: &D1Database, q: &impl Fn(&str) -> Option<String>) -> Result<Response> {
    // ?day=YYYY-MM-DD gives that one Vancouver day (pagebook's daily pull, #4322); otherwise the last `days` days.
    // At the 5,000-row cap the answer says truncated: true, so a reader does not take a cut for the whole.
    let days: i64 = q("days").and_then(|v| v.parse().ok()).unwrap_or(7).clamp(1, 365);
    let one_day = match one_day_of(q("day")) { Ok(d) => d, Err(bad) => return Ok(bad) };
    let from = if one_day.is_empty() { day_before(days - 1) } else { one_day.clone() };
    let views = db
        .prepare("SELECT * FROM views WHERE (CASE WHEN ?2 = '' THEN day >= ?1 ELSE day = ?2 END) ORDER BY at DESC LIMIT 5000")
        .bind(&[s(&from), s(&one_day)])?.all().await?.results::<serde_json::Value>()?;
    let truncated = views.len() == 5000;
    Response::from_json(&serde_json::json!({ "from": from, "truncated": truncated, "note": "one row per page view whose script ran; ip, visitor and place are empty for EU, EEA and UK visitors; visitor = sha256(salt, ip, user agent)", "views": views }))
}
