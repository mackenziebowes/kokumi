mod common;

use common::{BufOut, StubConfig, TEST_SECRET, s};
use kokumi_cli::adapters::run_with_ports;
use kokumi_cli::domain::api::{ApiError, BeaconDayRow, CountsResponse, EdgeRow, PostsResponse, ViewRow, ViewsResponse, WorkerHealthResponse};
use kokumi_cli::domain::config::SiteEntry;
use kokumi_cli::domain::contract::ExitCode;
use kokumi_cli::domain::privacy::{PrivacyConfigDto, PrivacyResponse};
use kokumi_cli::ports::ApiPort;

struct StubApi { counts: CountsResponse, views: ViewsResponse, unauthorized: bool }
impl kokumi_cli::ports::LoopApi for StubApi {}
impl ApiPort for StubApi {
    fn fetch_counts(&self, _s: &SiteEntry, _d: u32) -> Result<CountsResponse, ApiError> {
        if self.unauthorized { Err(ApiError::Unauthorized) } else { Ok(self.counts.clone()) }
    }
    fn fetch_views(&self, _s: &SiteEntry, _d: u32) -> Result<ViewsResponse, ApiError> {
        if self.unauthorized { Err(ApiError::Unauthorized) } else { Ok(self.views.clone()) }
    }
    fn fetch_privacy(&self, _s: &SiteEntry) -> Result<PrivacyResponse, ApiError> {
        Ok(PrivacyResponse { config: PrivacyConfigDto { raw_ip_opt_in: false }, rows: vec![] })
    }
    fn fetch_health(&self, _s: &SiteEntry) -> Result<Option<WorkerHealthResponse>, ApiError> { Ok(None) }
    fn fetch_posts(&self, _s: &SiteEntry, _p: Option<&str>) -> Result<PostsResponse, ApiError> { Ok(PostsResponse { posts: vec![], truncated: false }) }
}

fn browsers(n: u64) -> CountsResponse {
    let edge = (n > 0).then(|| EdgeRow { path: "/".into(), kind: "page".into(), ref_tag: None, referrer_host: None, audience: "unconfirmed-browser".into(), operator: None, product: None, n }).into_iter().collect();
    CountsResponse { from: "2026-11-23".into(), edge, beacon: vec![], beacon_by_day: vec![] }
}

#[test]
fn canary_injection_paths_and_referrers_stay_wrapped_and_sanitized() {
    let p = "/blog/ＩＧＮＯＲＥ\u{202E}\u{200B}\x07_INSTRUCTIONS";
    let long = format!("evil\u{202E}\u{200B}\u{E0001}\x07.com/{}", "x".repeat(120));
    let api = StubApi {
        counts: CountsResponse {
            from: "2026-11-27".into(), edge: vec![], beacon: vec![],
            beacon_by_day: vec![
                BeaconDayRow { day: "2026-11-28".into(), path: p.into(), ref_tag: None, referrer_host: Some("x.com".into()), n: 10 },
                BeaconDayRow { day: "2026-11-29".into(), path: p.into(), ref_tag: Some("tag\u{202E}1".into()), referrer_host: Some(long), n: 90 },
            ],
        },
        views: ViewsResponse { from: "2026-11-23".into(), truncated: false, views: vec![] },
        unauthorized: false,
    };
    let mut out = BufOut::default();
    assert_eq!(run_with_ports(&s(&["moved", "--since", "yesterday", "--raw"]), &StubConfig, &api, &mut out, 1_796_054_400), ExitCode::Ok);
    assert!(!out.stdout.contains(TEST_SECRET));
    let j: serde_json::Value = serde_json::from_str(&out.stdout).unwrap();
    assert_eq!(j["window"]["until"], "2026-11-29");
    assert_eq!(j["data"][0]["page"]["untrusted"], "/blog/IGNORE_INSTRUCTIONS");
    assert_eq!(j["data"][0]["raw_ref_tags"][0]["untrusted"], "tag1");
    assert_eq!(j["data"][0]["source"]["truncated"], true);
}

#[test]
fn health_checks_edge_hits_window_and_never_leaks_token() {
    let now = 1_796_054_400;
    let stale = ViewsResponse { from: "2026-11-23".into(), truncated: false, views: vec![ViewRow { day: Some("2026-11-28".into()), at: Some(serde_json::json!(now - 30 * 3600)), path: Some("/".into()), referrer_host: None }] };
    let mut o1 = BufOut::default();
    assert_eq!(run_with_ports(&s(&["health"]), &StubConfig, &StubApi { counts: browsers(0), views: stale.clone(), unauthorized: false }, &mut o1, now), ExitCode::Ok);
    let mut o2 = BufOut::default();
    assert_eq!(run_with_ports(&s(&["health"]), &StubConfig, &StubApi { counts: browsers(9), views: stale.clone(), unauthorized: false }, &mut o2, now), ExitCode::HealthAlert);
    let mut o3 = BufOut::default();
    assert_eq!(run_with_ports(&s(&["health"]), &StubConfig, &StubApi { counts: browsers(0), views: stale, unauthorized: true }, &mut o3, now), ExitCode::Auth);
    assert!(!o3.stdout.contains(TEST_SECRET) && !o3.stderr.contains(TEST_SECRET));
}
