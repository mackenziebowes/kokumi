mod common;

use common::{BufOut, StubConfig, s};
use kokumi_cli::adapters::run_with_ports;
use kokumi_cli::domain::api::{ApiError, CanaryReport, CountsResponse, EdgeRow, PostsResponse, ViewRow, ViewsResponse, WorkerHealthResponse};
use kokumi_cli::domain::config::SiteEntry;
use kokumi_cli::domain::contract::ExitCode;
use kokumi_cli::domain::limits::{LimitLevel, LimitSnapshot, QuotaGauge};
use kokumi_cli::domain::privacy::{PrivacyConfigDto, PrivacyResponse};
use kokumi_cli::ports::ApiPort;

struct LimitsApi {
    views: ViewsResponse,
    counts: CountsResponse,
    limits: LimitSnapshot,
}

impl kokumi_cli::ports::LoopApi for LimitsApi {}
impl ApiPort for LimitsApi {
    fn fetch_counts(&self, _s: &SiteEntry, _d: u32) -> Result<CountsResponse, ApiError> { Ok(self.counts.clone()) }
    fn fetch_views(&self, _s: &SiteEntry, _d: u32) -> Result<ViewsResponse, ApiError> { Ok(self.views.clone()) }
    fn fetch_privacy(&self, _s: &SiteEntry) -> Result<PrivacyResponse, ApiError> {
        Ok(PrivacyResponse { config: PrivacyConfigDto { raw_ip_opt_in: false }, rows: vec![] })
    }
    fn fetch_health(&self, _s: &SiteEntry) -> Result<Option<WorkerHealthResponse>, ApiError> {
        Ok(Some(WorkerHealthResponse {
            canary: CanaryReport { ok: true, checked: 5, failures: vec![] },
            limits: Some(self.limits.clone()),
        }))
    }
    fn fetch_posts(&self, _s: &SiteEntry, _p: Option<&str>) -> Result<PostsResponse, ApiError> { Ok(PostsResponse { posts: vec![], truncated: false }) }
}

fn fresh_views(now: i64) -> ViewsResponse {
    ViewsResponse {
        from: "2026-11-23".into(),
        truncated: false,
        views: vec![ViewRow { day: Some("2026-11-30".into()), at: Some(serde_json::json!(now - 60)), path: Some("/".into()), referrer_host: None }],
    }
}

fn stale_views(now: i64) -> ViewsResponse {
    ViewsResponse {
        from: "2026-11-23".into(),
        truncated: false,
        views: vec![ViewRow { day: Some("2026-11-28".into()), at: Some(serde_json::json!(now - 30 * 3600)), path: Some("/".into()), referrer_host: None }],
    }
}

#[test]
fn near_limit_and_exhausted_precedence_return_exit_code_5() {
    let now = 1_796_054_400;
    let empty_counts = CountsResponse { from: "2026-11-23".into(), edge: vec![], beacon: vec![], beacon_by_day: vec![] };
    let near_api = LimitsApi {
        views: fresh_views(now),
        counts: empty_counts,
        limits: LimitSnapshot {
            level: LimitLevel::NearLimit,
            dropped_writes: 0,
            last_drop_reason: None,
            gauges: vec![QuotaGauge { resource: "d1_writes_today".into(), used: 80_000, limit: 100_000, pct: 80, level: LimitLevel::NearLimit }],
        },
    };
    let mut out1 = BufOut::default();
    assert_eq!(run_with_ports(&s(&["health"]), &StubConfig, &near_api, &mut out1, now), ExitCode::Limit);
    let j1: serde_json::Value = serde_json::from_str(&out1.stdout).unwrap();
    assert_eq!(j1["data"]["state"], "near_limit");
    assert!(j1["data"]["meaning"].as_str().unwrap().contains("never upgrade"));

    // Combined stale beacon + browser edge hits + LimitReached -> ExitCode::Limit (5) wins over StaleBeacon (3).
    let edge_counts = CountsResponse {
        from: "2026-11-23".into(),
        edge: vec![EdgeRow { path: "/".into(), kind: "page".into(), ref_tag: None, referrer_host: None, audience: "unconfirmed-browser".into(), operator: None, product: None, n: 500 }],
        beacon: vec![],
        beacon_by_day: vec![],
    };
    let exhausted_api = LimitsApi {
        views: stale_views(now),
        counts: edge_counts,
        limits: LimitSnapshot {
            level: LimitLevel::LimitReached,
            dropped_writes: 12,
            last_drop_reason: Some("quota_exceeded".into()),
            gauges: vec![QuotaGauge { resource: "d1_writes_today".into(), used: 98_000, limit: 100_000, pct: 98, level: LimitLevel::LimitReached }],
        },
    };
    let mut out2 = BufOut::default();
    assert_eq!(run_with_ports(&s(&["health"]), &StubConfig, &exhausted_api, &mut out2, now), ExitCode::Limit);
    let j2: serde_json::Value = serde_json::from_str(&out2.stdout).unwrap();
    assert_eq!(j2["data"]["state"], "limit_exhausted");
}

#[test]
fn transient_dropped_writes_trip_health_alert_3() {
    let now = 1_796_054_400;
    let api = LimitsApi {
        views: fresh_views(now),
        counts: CountsResponse { from: "2026-11-23".into(), edge: vec![], beacon: vec![], beacon_by_day: vec![] },
        limits: LimitSnapshot { level: LimitLevel::Ok, dropped_writes: 3, last_drop_reason: Some("transient".into()), gauges: vec![] },
    };
    let mut out = BufOut::default();
    assert_eq!(run_with_ports(&s(&["health"]), &StubConfig, &api, &mut out, now), ExitCode::HealthAlert);
    let j: serde_json::Value = serde_json::from_str(&out.stdout).unwrap();
    assert_eq!(j["data"]["state"], "write_drop_detected");
}
