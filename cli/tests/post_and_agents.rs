mod common;

use common::{BufOut, StubConfig, s};
use kokumi_cli::adapters::run_with_ports;
use kokumi_cli::domain::api::{ApiError, BeaconDayRow, BeaconRow, CountsResponse, EdgeRow, PostRow, PostsResponse, ViewsResponse, WorkerHealthResponse};
use kokumi_cli::domain::config::SiteEntry;
use kokumi_cli::domain::contract::ExitCode;
use kokumi_cli::domain::privacy::{PrivacyConfigDto, PrivacyResponse};
use kokumi_cli::ports::ApiPort;

fn edge(path: &str, kind: &str, aud: &str, op: &str, prod: &str, n: u64) -> EdgeRow {
    EdgeRow { path: path.into(), kind: kind.into(), ref_tag: None, referrer_host: None, audience: aud.into(), operator: Some(op.into()), product: Some(prod.into()), n }
}

struct StubApi;
impl kokumi_cli::ports::LoopApi for StubApi {}
impl ApiPort for StubApi {
    fn fetch_counts(&self, _s: &SiteEntry, _d: u32) -> Result<CountsResponse, ApiError> {
        Ok(CountsResponse {
            from: "2026-11-20".into(),
            edge: vec![
                edge("/blog/why-umami", "page", "verified-agent", "OpenAI", "OAI-SearchBot", 12),
                edge("/blog/why-umami", "twin", "verified-agent", "OpenAI", "OAI-SearchBot", 5),
                edge("/blog/spoofed", "page", "claimed-agent", "OpenAI", "OAI-SearchBot", 20),
                edge("/llms.txt", "llms.txt", "claimed-agent", "Anthropic", "ClaudeBot", 3),
            ],
            beacon: vec![
                BeaconRow { path: "/blog/why-umami".into(), ref_tag: Some("chatgpt-com".into()), referrer_host: Some("chatgpt.com".into()), n: 8 },
                BeaconRow { path: "/blog/why-umami".into(), ref_tag: None, referrer_host: Some("".into()), n: 15 },
                BeaconRow { path: "/blog/spoofed".into(), ref_tag: None, referrer_host: Some("".into()), n: 50 },
            ],
            beacon_by_day: vec![
                BeaconDayRow { day: "2026-11-20".into(), path: "/other".into(), ref_tag: None, referrer_host: None, n: 10 },
                BeaconDayRow { day: "2026-11-24".into(), path: "/blog/why-umami".into(), ref_tag: None, referrer_host: None, n: 60 },
            ],
        })
    }
    fn fetch_views(&self, _s: &SiteEntry, _d: u32) -> Result<ViewsResponse, ApiError> {
        Ok(ViewsResponse { from: "2026-11-23".into(), truncated: false, views: vec![] })
    }
    fn fetch_privacy(&self, _s: &SiteEntry) -> Result<PrivacyResponse, ApiError> {
        Ok(PrivacyResponse { config: PrivacyConfigDto { raw_ip_opt_in: false }, rows: vec![] })
    }
    fn fetch_health(&self, _s: &SiteEntry) -> Result<Option<WorkerHealthResponse>, ApiError> { Ok(None) }
    fn fetch_posts(&self, _s: &SiteEntry, _p: Option<&str>) -> Result<PostsResponse, ApiError> {
        Ok(PostsResponse {
            posts: vec![PostRow { path: "/blog/why-umami".into(), title: Some("Why Umami".into()), published_at: Some("2026-11-24T16:00:00Z".into()), label: Some("post".into()) }],
            truncated: false,
        })
    }
}

#[test]
fn post_scores_day1_counted_and_today_and_day30_pending() {
    let mut out = BufOut::default();
    assert_eq!(run_with_ports(&s(&["post", "why-umami"]), &StubConfig, &StubApi, &mut out, 1_796_054_400), ExitCode::Ok);
    let json: serde_json::Value = serde_json::from_str(&out.stdout).unwrap();
    assert_eq!(json["data"]["checkpoints"][0]["state"], "counted");
    assert_eq!(json["data"]["checkpoints"][0]["people"], 60);
    assert_eq!(json["data"]["checkpoints"][1]["state"], "pending");
    assert_eq!(json["data"]["checkpoints"][2]["state"], "pending");
}

#[test]
fn agents_splits_verified_claimed_kinds_and_excludes_spoofed_from_cited_likely() {
    let mut out = BufOut::default();
    assert_eq!(run_with_ports(&s(&["agents", "--cited"]), &StubConfig, &StubApi, &mut out, 1_796_054_400), ExitCode::Ok);
    let json: serde_json::Value = serde_json::from_str(&out.stdout).unwrap();
    let agents = json["data"]["agents"].as_array().unwrap();
    assert_eq!(agents[0]["band"], "claimed-agent");
    assert_eq!(agents[0]["pages"], 20);
    assert_eq!(agents[1]["band"], "verified-agent");
    assert_eq!((agents[1]["pages"].as_u64(), agents[1]["twins"].as_u64()), (Some(12), Some(5)));
    let cited = json["data"]["cited"].as_array().unwrap();
    assert!(cited.iter().any(|c| c["band"] == "cited-confirmed" && c["visits"] == 8));
    assert!(cited.iter().any(|c| c["band"] == "cited-likely" && c["visits"] == 15));
}
