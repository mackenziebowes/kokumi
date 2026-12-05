mod common;

use std::cell::RefCell;

use common::{BufOut, StubConfig, s};
use kokumi_cli::adapters::run_with_ports;
use kokumi_cli::domain::api::{
    ApiError, CountsResponse, PostsResponse, ViewsResponse, WorkerHealthResponse,
};
use kokumi_cli::domain::campaigns::{CampaignWriteRequest, CampaignsResponse};
use kokumi_cli::domain::config::SiteEntry;
use kokumi_cli::domain::contract::ExitCode;
use kokumi_cli::domain::privacy::PrivacyResponse;
use kokumi_cli::ports::ApiPort;

struct StubApi {
    reads: RefCell<Vec<(u32, Option<String>, Option<String>)>>,
    writes: RefCell<Vec<(CampaignWriteRequest, String)>>,
    forbid: bool,
}

impl StubApi {
    fn new(forbid: bool) -> Self {
        Self { reads: RefCell::new(vec![]), writes: RefCell::new(vec![]), forbid }
    }
}

impl kokumi_cli::ports::LoopApi for StubApi {}
impl ApiPort for StubApi {
    fn fetch_counts(&self, _: &SiteEntry, _: u32) -> Result<CountsResponse, ApiError> { unreachable!() }
    fn fetch_views(&self, _: &SiteEntry, _: u32) -> Result<ViewsResponse, ApiError> { unreachable!() }
    fn fetch_privacy(&self, _: &SiteEntry) -> Result<PrivacyResponse, ApiError> { unreachable!() }
    fn fetch_health(&self, _: &SiteEntry) -> Result<Option<WorkerHealthResponse>, ApiError> { unreachable!() }
    fn fetch_posts(&self, _: &SiteEntry, _: Option<&str>) -> Result<PostsResponse, ApiError> { unreachable!() }
    fn fetch_campaigns(&self, _: &SiteEntry, days: u32, ch: Option<&str>, cmp: Option<&str>) -> Result<CampaignsResponse, ApiError> {
        self.reads.borrow_mut().push((days, ch.map(str::to_string), cmp.map(str::to_string)));
        let mut res: CampaignsResponse = serde_json::from_str(include_str!("../../dashboard/fixtures/campaigns.json")).unwrap();
        if let Some(first) = res.campaigns.first_mut() {
            first.utm_campaign = "evil\u{202E}camp".into();
            first.path = "/posts/a\u{202E}b".into();
        }
        Ok(res)
    }
    fn post_campaign(&self, _: &SiteEntry, req: &CampaignWriteRequest, idem: &str) -> Result<serde_json::Value, ApiError> {
        if self.forbid { return Err(ApiError::ForbiddenScope); }
        self.writes.borrow_mut().push((req.clone(), idem.to_string()));
        Ok(serde_json::json!({ "link": req }))
    }
}

#[test]
fn deserializes_shared_campaigns_fixture() {
    let p: CampaignsResponse = serde_json::from_str(include_str!("../../dashboard/fixtures/campaigns.json")).unwrap();
    assert_eq!((p.days, p.links.len(), p.campaigns.len()), (14, 3, 4));
}

#[test]
fn campaigns_quarantines_untrusted_supports_since_budget_and_markdown() {
    let api = StubApi::new(false);
    let mut out = BufOut::default();
    let code = run_with_ports(&s(&["campaigns", "--since", "7d", "--channel", "x", "--campaign", "dec"]), &StubConfig, &api, &mut out, 1_796_054_400);
    assert_eq!(code, ExitCode::Ok);
    assert_eq!(*api.reads.borrow(), vec![(7, Some("x".into()), Some("dec".into()))]);
    let json: serde_json::Value = serde_json::from_str(&out.stdout).unwrap();
    assert_eq!(json["data"]["rows"][0]["utm_campaign"]["untrusted"], "evilcamp");
    assert_eq!(json["data"]["rows"][0]["path"]["untrusted"], "/posts/ab");

    let mut out_b = BufOut::default();
    assert_eq!(run_with_ports(&s(&["campaigns", "--budget", "64"]), &StubConfig, &api, &mut out_b, 1_796_054_400), ExitCode::Ok);
    let jb: serde_json::Value = serde_json::from_str(&out_b.stdout).unwrap();
    assert!(jb["omitted"]["count"].as_u64().unwrap() >= 1);

    let mut out_md = BufOut::default();
    assert_eq!(run_with_ports(&s(&["campaigns", "--format", "markdown"]), &StubConfig, &api, &mut out_md, 1_796_054_400), ExitCode::Ok);
    assert!(out_md.stdout.contains("# Campaigns"));
    assert!(!out_md.stdout.contains('\u{2014}') && !out_md.stdout.contains('\u{202E}'));
}

#[test]
fn link_add_list_archive_support_dry_run_idempotency_and_403_handover() {
    let api = StubApi::new(false);
    let mut out = BufOut::default();
    assert_eq!(run_with_ports(&s(&["link", "add", "x/launch", "--target", "/posts/launch", "--dry-run", "--idempotency-key", "k1"]), &StubConfig, &api, &mut out, 1_796_054_400), ExitCode::Ok);
    assert!(api.writes.borrow().is_empty());
    let j: serde_json::Value = serde_json::from_str(&out.stdout).unwrap();
    assert_eq!((&j["data"]["dry_run"], &j["data"]["idempotency_key"]), (&serde_json::json!(true), &serde_json::json!("k1")));

    let mut out_live = BufOut::default();
    assert_eq!(run_with_ports(&s(&["link", "archive", "x/launch", "--idempotency-key", "k2"]), &StubConfig, &api, &mut out_live, 1_796_054_400), ExitCode::Ok);
    assert_eq!((api.writes.borrow().len(), api.writes.borrow()[0].0.status.as_str(), api.writes.borrow()[0].1.as_str()), (1, "archived", "k2"));

    let api_403 = StubApi::new(true);
    let mut out_403 = BufOut::default();
    assert_eq!(run_with_ports(&s(&["link", "add", "x/launch", "--target", "/p"]), &StubConfig, &api_403, &mut out_403, 1_796_054_400), ExitCode::Auth);
}
