//! /api/v1/counts: edge hits and beacon visits, summed and by day.
use crate::days::day_before;
use crate::s;
use worker::*;

pub(super) async fn report(db: &D1Database, q: &impl Fn(&str) -> Option<String>) -> Result<Response> {
    let days: i64 = q("days").and_then(|v| v.parse().ok()).unwrap_or(7).clamp(1, 365);
    let from = day_before(days - 1);
    let edge = db
        .prepare("SELECT path, kind, ref, referrer_host, audience, operator, product, SUM(n) AS n FROM hits WHERE day >= ?1 GROUP BY path, kind, ref, referrer_host, audience, operator, product ORDER BY n DESC")
        .bind(&[s(&from)])?.all().await?.results::<serde_json::Value>()?;
    let beacon = db
        .prepare("SELECT path, ref, referrer_host, SUM(n) AS n FROM visits WHERE day >= ?1 GROUP BY path, ref, referrer_host ORDER BY n DESC")
        .bind(&[s(&from)])?.all().await?.results::<serde_json::Value>()?;
    // The same reports with the day kept, so a reader can say how many people came on a day.
    let beacon_by_day = db
        .prepare("SELECT day, path, ref, referrer_host, n FROM visits WHERE day >= ?1 ORDER BY day DESC, n DESC")
        .bind(&[s(&from)])?.all().await?.results::<serde_json::Value>()?;
    Response::from_json(&serde_json::json!({
        "from": from,
        "note": "edge: every counted request, by who asked (audience). beacon: pages whose JavaScript ran, so a person; a person is also in edge as unconfirmed-browser. beacon_by_day: the same reports, one row per day",
        "edge": edge, "beacon": beacon, "beacon_by_day": beacon_by_day
    }))
}
