use serde::Deserialize;
use worker::*;

use crate::limits::{LimitSnapshot, build_snapshot, load_limits, snapshot_counters};
use crate::s;

async fn sum_day(db: &D1Database, sql: &str, day: Option<&str>) -> u64 {
    #[derive(Deserialize)]
    struct NumRow {
        n: Option<f64>,
    }
    let prep = db.prepare(sql);
    let q = match day {
        Some(d) => match prep.bind(&[s(d)]) {
            Ok(bound) => bound,
            Err(_) => return 0,
        },
        None => prep,
    };
    q.first::<NumRow>(None).await.ok().flatten().and_then(|r| r.n).unwrap_or(0.0).max(0.0) as u64
}

pub async fn snapshot(db: &D1Database, today: &str) -> LimitSnapshot {
    let limits = load_limits();
    let hits = sum_day(db, "SELECT COALESCE(SUM(n),0) AS n FROM hits WHERE day = ?1", Some(today)).await;
    let visits = sum_day(db, "SELECT COALESCE(SUM(n),0) AS n FROM visits WHERE day = ?1", Some(today)).await;
    let views = sum_day(db, "SELECT COUNT(*) AS n FROM views WHERE day = ?1", Some(today)).await;
    let d1_writes = hits.saturating_add(visits).saturating_add(views.saturating_mul(2));
    let req_est = hits.saturating_add(visits.saturating_mul(2));
    let pages = sum_day(db, "PRAGMA page_count", None).await;
    let page_sz = sum_day(db, "PRAGMA page_size", None).await;
    let storage = pages.saturating_mul(page_sz);
    let (dropped, reason) = snapshot_counters();
    build_snapshot(&limits, d1_writes, storage, req_est, dropped, reason)
}
