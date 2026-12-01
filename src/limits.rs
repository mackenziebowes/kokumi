//! Free-plan cost guards and lock-free isolate write-drop telemetry.
mod store;

use std::sync::atomic::{AtomicU8, AtomicU64, Ordering};

use serde::{Deserialize, Serialize};

pub use store::snapshot;

static DROPPED_WRITES: AtomicU64 = AtomicU64::new(0);
static LAST_DROP_REASON: AtomicU8 = AtomicU8::new(0);

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
#[repr(u8)]
pub enum DropReason {
    QuotaExceeded = 1,
    StorageFull = 2,
    Transient = 3,
}

impl DropReason {
    pub fn name(self) -> &'static str {
        match self { Self::QuotaExceeded => "quota_exceeded", Self::StorageFull => "storage_full", Self::Transient => "transient" }
    }

    fn from_u8(v: u8) -> Option<Self> {
        match v { 1 => Some(Self::QuotaExceeded), 2 => Some(Self::StorageFull), 3 => Some(Self::Transient), _ => None }
    }
}

#[derive(Clone, Debug, Deserialize)]
pub struct FreePlanLimits {
    pub workers_requests_per_day: u64,
    pub d1_rows_written_per_day: u64,
    pub d1_storage_bytes: u64,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum LimitLevel {
    Ok,
    NearLimit,
    LimitReached,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct QuotaGauge {
    pub resource: String,
    pub used: u64,
    pub limit: u64,
    pub pct: u8,
    pub level: LimitLevel,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct LimitSnapshot {
    pub level: LimitLevel,
    pub dropped_writes: u64,
    pub last_drop_reason: Option<String>,
    pub gauges: Vec<QuotaGauge>,
}

pub fn load_limits() -> FreePlanLimits {
    serde_json::from_str(include_str!("../limits/cloudflare-free.json"))
        .expect("embedded limits/cloudflare-free.json must parse")
}

pub fn classify_write_error(msg: &str) -> DropReason {
    let low = msg.to_ascii_lowercase();
    if low.contains("quota") || low.contains("limit exceeded") || low.contains("rows written") || low.contains("daily") {
        DropReason::QuotaExceeded
    } else if low.contains("storage") || low.contains("database is full") || low.contains("disk full") || low.contains("max size") {
        DropReason::StorageFull
    } else {
        DropReason::Transient
    }
}

pub fn note_write_failure(msg: &str) {
    DROPPED_WRITES.fetch_add(1, Ordering::Relaxed);
    let next = classify_write_error(msg) as u8;
    let cur = LAST_DROP_REASON.load(Ordering::Relaxed);
    if cur == 0 || next < cur {
        LAST_DROP_REASON.store(next, Ordering::Relaxed);
    }
}

pub(crate) fn snapshot_counters() -> (u64, Option<DropReason>) {
    (DROPPED_WRITES.load(Ordering::Relaxed), DropReason::from_u8(LAST_DROP_REASON.load(Ordering::Relaxed)))
}

fn gauge(resource: &str, used: u64, limit: u64) -> QuotaGauge {
    let pct = if limit == 0 { 100 } else { ((used.saturating_mul(100)) / limit).min(100) as u8 };
    let level = match pct {
        95..=u8::MAX => LimitLevel::LimitReached,
        75..=94 => LimitLevel::NearLimit,
        _ => LimitLevel::Ok,
    };
    QuotaGauge { resource: resource.into(), used, limit, pct, level }
}

pub fn build_snapshot(
    limits: &FreePlanLimits,
    d1_writes_today: u64,
    d1_storage_bytes: u64,
    worker_requests_est: u64,
    dropped_writes: u64,
    last_reason: Option<DropReason>,
) -> LimitSnapshot {
    let gauges = vec![
        gauge("d1_writes_today", d1_writes_today, limits.d1_rows_written_per_day),
        gauge("d1_storage_bytes", d1_storage_bytes, limits.d1_storage_bytes),
        gauge("worker_requests_est", worker_requests_est, limits.workers_requests_per_day),
    ];
    let hit_drop = matches!(last_reason, Some(DropReason::QuotaExceeded | DropReason::StorageFull));
    let mut level = if hit_drop { LimitLevel::LimitReached } else { LimitLevel::Ok };
    for g in &gauges {
        match g.level {
            LimitLevel::LimitReached => level = LimitLevel::LimitReached,
            LimitLevel::NearLimit if level == LimitLevel::Ok => level = LimitLevel::NearLimit,
            _ => {}
        }
    }
    LimitSnapshot { level, dropped_writes, last_drop_reason: last_reason.map(|r| r.name().into()), gauges }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classifies_write_errors_and_computes_snapshot_levels() {
        assert_eq!(classify_write_error("D1 daily rows written quota exceeded"), DropReason::QuotaExceeded);
        assert_eq!(classify_write_error("database is full: max size"), DropReason::StorageFull);
        assert_eq!(classify_write_error("network timeout"), DropReason::Transient);

        let limits = load_limits();
        assert_eq!(build_snapshot(&limits, 50_000, 0, 10_000, 0, None).level, LimitLevel::Ok);
        assert_eq!(build_snapshot(&limits, 80_000, 0, 10_000, 0, None).level, LimitLevel::NearLimit);
        assert_eq!(build_snapshot(&limits, 96_000, 0, 10_000, 0, None).level, LimitLevel::LimitReached);
        assert_eq!(build_snapshot(&limits, 0, 0, 0, 1, Some(DropReason::QuotaExceeded)).level, LimitLevel::LimitReached);
    }
}
