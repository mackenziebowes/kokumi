mod common;

use common::{BufOut, StubConfig, s};
use kokumi_cli::adapters::run_with_ports;
use kokumi_cli::domain::api::{ApiError, CanaryReport, CountsResponse, PostsResponse, ViewRow, ViewsResponse, WorkerHealthResponse};
use kokumi_cli::domain::config::SiteEntry;
use kokumi_cli::domain::contract::ExitCode;
use kokumi_cli::domain::privacy::{PrivacyConfigDto, PrivacyResponse, PrivacyRow};
use kokumi_cli::ports::ApiPort;

struct PrivacyAndCanaryApi { canary_ok: bool }
impl kokumi_cli::ports::LoopApi for PrivacyAndCanaryApi {}
impl ApiPort for PrivacyAndCanaryApi {
    fn fetch_counts(&self, _site: &SiteEntry, _days: u32) -> Result<CountsResponse, ApiError> {
        Ok(CountsResponse { from: "2026-11-23".into(), edge: vec![], beacon: vec![], beacon_by_day: vec![] })
    }
    fn fetch_views(&self, _site: &SiteEntry, _days: u32) -> Result<ViewsResponse, ApiError> {
        Ok(ViewsResponse {
            from: "2026-11-23".into(),
            truncated: false,
            views: vec![ViewRow { day: Some("2026-11-30".into()), at: Some(serde_json::json!(1_796_054_300)), path: Some("/".into()), referrer_host: None }],
        })
    }
    fn fetch_privacy(&self, _site: &SiteEntry) -> Result<PrivacyResponse, ApiError> {
        Ok(PrivacyResponse {
            config: PrivacyConfigDto { raw_ip_opt_in: false },
            rows: vec![PrivacyRow { name: "Reader views".into(), keeps: "Daily key".into(), omits: "No raw IP".into() }],
        })
    }
    fn fetch_health(&self, _site: &SiteEntry) -> Result<Option<WorkerHealthResponse>, ApiError> {
        Ok(Some(WorkerHealthResponse {
            canary: CanaryReport {
                ok: self.canary_ok,
                checked: 5,
                failures: if self.canary_ok { vec![] } else { vec!["spoofed_gptbot: expected claimed-agent".into()] },
            },
            limits: None,
        }))
    }
    fn fetch_posts(&self, _site: &SiteEntry, _path: Option<&str>) -> Result<PostsResponse, ApiError> {
        Ok(PostsResponse { posts: vec![], truncated: false })
    }
}

#[test]
fn privacy_command_renders_summary_and_json_ts_and_md_tables() {
    let api = PrivacyAndCanaryApi { canary_ok: true };
    let mut summary_out = BufOut::default();
    assert_eq!(run_with_ports(&s(&["privacy"]), &StubConfig, &api, &mut summary_out, 1_796_054_400), ExitCode::Ok);
    let summary: serde_json::Value = serde_json::from_str(&summary_out.stdout).unwrap();
    assert_eq!(summary["data"]["row_count"], 1);
    assert!(summary["data"].get("rows").is_none());
    assert!(summary["next"].as_array().unwrap().iter().any(|v| v == "kokumi privacy --table"));

    let mut json_out = BufOut::default();
    assert_eq!(run_with_ports(&s(&["privacy", "--table"]), &StubConfig, &api, &mut json_out, 1_796_054_400), ExitCode::Ok);
    let parsed: serde_json::Value = serde_json::from_str(&json_out.stdout).unwrap();
    assert_eq!(parsed["command"], "privacy");
    assert_eq!(parsed["data"]["rows"][0]["name"], "Reader views");

    let mut ts_out = BufOut::default();
    assert_eq!(run_with_ports(&s(&["privacy", "--table", "--format", "ts"]), &StubConfig, &api, &mut ts_out, 1_796_054_400), ExitCode::Ok);
    assert!(ts_out.stdout.contains("export const privacyRows: PrivacyRow[] ="));

    let mut md_out = BufOut::default();
    assert_eq!(run_with_ports(&s(&["privacy", "--table", "--format", "md"]), &StubConfig, &api, &mut md_out, 1_796_054_400), ExitCode::Ok);
    assert!(md_out.stdout.contains("| Reader views | Daily key | No raw IP |"));
}

#[test]
fn canary_drift_trips_health_alert_even_with_fresh_beacons() {
    let api = PrivacyAndCanaryApi { canary_ok: false };
    let mut out = BufOut::default();
    assert_eq!(run_with_ports(&s(&["health"]), &StubConfig, &api, &mut out, 1_796_054_400), ExitCode::HealthAlert);
    let parsed: serde_json::Value = serde_json::from_str(&out.stdout).unwrap();
    assert_eq!(parsed["data"]["state"], "canary_drift");
    assert_eq!(parsed["data"]["canary_ok"], false);
}
