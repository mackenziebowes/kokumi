mod common;

use std::cell::RefCell;

use common::{BufOut, StubConfig, s};
use kokumi_cli::adapters::run_with_ports;
use kokumi_cli::domain::api::{
    ApiError, CitationsResponse, CountsResponse, PostsResponse, ViewsResponse,
    WorkerHealthResponse,
};
use kokumi_cli::domain::config::SiteEntry;
use kokumi_cli::domain::contract::ExitCode;
use kokumi_cli::domain::privacy::PrivacyResponse;
use kokumi_cli::ports::ApiPort;

struct StubCitationsApi {
    calls: RefCell<Vec<(u32, Option<String>, bool)>>,
}

impl StubCitationsApi {
    fn new() -> Self {
        Self { calls: RefCell::new(vec![]) }
    }
}

impl kokumi_cli::ports::LoopApi for StubCitationsApi {}
impl ApiPort for StubCitationsApi {
    fn fetch_counts(&self, _s: &SiteEntry, _d: u32) -> Result<CountsResponse, ApiError> {
        unreachable!()
    }
    fn fetch_views(&self, _s: &SiteEntry, _d: u32) -> Result<ViewsResponse, ApiError> {
        unreachable!()
    }
    fn fetch_privacy(&self, _s: &SiteEntry) -> Result<PrivacyResponse, ApiError> {
        unreachable!()
    }
    fn fetch_health(&self, _s: &SiteEntry) -> Result<Option<WorkerHealthResponse>, ApiError> {
        unreachable!()
    }
    fn fetch_posts(&self, _s: &SiteEntry, _p: Option<&str>) -> Result<PostsResponse, ApiError> {
        unreachable!()
    }
    fn fetch_citations(
        &self,
        _site: &SiteEntry,
        days: u32,
        state: Option<&str>,
        meta: bool,
    ) -> Result<CitationsResponse, ApiError> {
        self.calls.borrow_mut().push((days, state.map(str::to_string), meta));
        let mut res: CitationsResponse =
            serde_json::from_str(include_str!("../../dashboard/fixtures/citations.json")).unwrap();
        if let Some(st) = state {
            res.rows.retain(|r| r.state.as_str() == st);
        }
        if !meta {
            res.meta = None;
        }
        if let Some(first) = res.rows.first_mut() {
            first.canonical_path = "/blog/evil\u{202E}path".into();
        }
        Ok(res)
    }
}

#[test]
fn deserializes_shared_citations_fixture() {
    let raw = include_str!("../../dashboard/fixtures/citations.json");
    let parsed: CitationsResponse = serde_json::from_str(raw).unwrap();
    assert_eq!(parsed.days, 14);
    assert_eq!(parsed.rows.len(), 6);
    assert!(parsed.meta.is_some());
}

#[test]
fn citations_quarantines_untrusted_paths_respects_meta_state_and_budget() {
    let api = StubCitationsApi::new();
    let mut out = BufOut::default();
    let code = run_with_ports(
        &s(&["citations", "--since", "28d", "--state", "cited-converting"]),
        &StubConfig,
        &api,
        &mut out,
        1_796_054_400,
    );
    assert_eq!(code, ExitCode::Ok);
    assert_eq!(*api.calls.borrow(), vec![(28, Some("cited-converting".into()), false)]);
    let json: serde_json::Value = serde_json::from_str(&out.stdout).unwrap();
    assert_eq!(json["command"], "citations");
    assert!(json["data"].get("meta").is_none());
    let row = &json["data"]["rows"][0];
    assert_eq!(row["canonical_path"]["untrusted"], "/blog/evilpath");
    assert_eq!(row["engines"][0]["engine"]["untrusted"], "chatgpt.com");

    // --budget trims rows into `omitted`
    let mut out_b = BufOut::default();
    assert_eq!(run_with_ports(&s(&["citations", "--budget", "64"]), &StubConfig, &api, &mut out_b, 1_796_054_400), ExitCode::Ok);
    let jb: serde_json::Value = serde_json::from_str(&out_b.stdout).unwrap();
    assert!(jb["omitted"]["count"].as_u64().unwrap() >= 1);
}

#[test]
fn agents_by_page_and_markdown_export_auto_include_meta_without_em_dash() {
    let api = StubCitationsApi::new();
    let mut out = BufOut::default();
    let code = run_with_ports(
        &s(&["agents", "--cited", "--by-page", "--format", "markdown"]),
        &StubConfig,
        &api,
        &mut out,
        1_796_054_400,
    );
    assert_eq!(code, ExitCode::Ok);
    assert_eq!(*api.calls.borrow(), vec![(7, None, true)]);
    assert!(out.stdout.contains("# AI Read vs. Cited"));
    assert!(out.stdout.contains("ranges_vintage=2026-10-17"));
    assert!(!out.stdout.contains('\u{2014}'));
    assert!(!out.stdout.contains('\u{202E}'));
}
