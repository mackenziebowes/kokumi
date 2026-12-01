//! /api/v1/geo: unlinked daily geographic totals (country, region, city).
use crate::days::day_before;
use crate::s;
use worker::*;

pub(super) async fn report(db: &D1Database, q: &impl Fn(&str) -> Option<String>) -> Result<Response> {
    let days: i64 = q("days").and_then(|v| v.parse().ok()).unwrap_or(7).clamp(1, 365);
    let from = day_before(days - 1);
    let geo = db
        .prepare("SELECT country, region, city, SUM(n) AS n FROM geo_hits WHERE day >= ?1 GROUP BY country, region, city ORDER BY n DESC LIMIT 500")
        .bind(&[s(&from)])?
        .all()
        .await?
        .results::<serde_json::Value>()?;
    let truncated = geo.len() == 500;
    Response::from_json(&serde_json::json!({ "from": from, "truncated": truncated, "geo": geo }))
}
