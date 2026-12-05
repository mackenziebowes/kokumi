//! GET /api/v1/reading: per-page p50/p75 dwell and scroll.
use worker::*;

use crate::loopm::{reading_report, vancouver_day};

use super::loop_rows::{Window, load_samples};

pub(super) async fn report(db: &D1Database, q: &impl Fn(&str) -> Option<String>) -> Result<Response> {
    let days: i64 = q("days").and_then(|v| v.parse().ok()).unwrap_or(14).clamp(1, 90);
    let path = q("path").unwrap_or_default();
    if !path.is_empty() && (!path.starts_with('/') || path.starts_with("//") || path.chars().count() > 200) {
        return Response::error("path must be an absolute path", 400);
    }
    let now = worker::Date::now().as_millis() as i64;
    let from_ms = now - days * 86_400_000;
    let (samples, truncated) = load_samples(db, &Window { from_ms, to_ms: now + 1, path }).await?;
    let mut report = reading_report(&samples, days, truncated);
    report["from"] = serde_json::json!(vancouver_day(from_ms));
    Response::from_json(&report)
}
