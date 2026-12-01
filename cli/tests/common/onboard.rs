#![allow(dead_code)]

use std::cell::RefCell;
use std::collections::BTreeMap;

use crate::common::{BufOut, s};
use kokumi_cli::adapters::run_with_all_ports;
use kokumi_cli::domain::api::{ApiError, CountsResponse, PostsResponse, ViewRow, ViewsResponse, WorkerHealthResponse};
use kokumi_cli::domain::config::{CliConfig, ConfigError, SiteEntry};
use kokumi_cli::domain::contract::ExitCode;
use kokumi_cli::domain::goals::GoalDef;
use kokumi_cli::domain::import::{ImportRow, ImportSource};
use kokumi_cli::domain::onboard::OnboardStateFile;
use kokumi_cli::domain::onboard_report::LocalPrereqs;
use kokumi_cli::domain::privacy::{PrivacyConfigDto, PrivacyResponse};
use kokumi_cli::ports::{ApiPort, ConfigPort, DeployPort};

#[derive(Default)]
pub struct MemConfig {
    pub cfg: RefCell<Option<CliConfig>>,
    pub states: RefCell<BTreeMap<String, OnboardStateFile>>,
    pub save_calls: RefCell<usize>,
}

impl ConfigPort for MemConfig {
    fn load(&self) -> Result<(CliConfig, Vec<String>), ConfigError> {
        self.cfg.borrow().clone().map(|c| (c, vec![])).ok_or_else(|| ConfigError::NotFound { path: "mem".into() })
    }
    fn save(&self, cfg: &CliConfig) -> Result<(), ConfigError> {
        *self.save_calls.borrow_mut() += 1;
        *self.cfg.borrow_mut() = Some(cfg.clone());
        Ok(())
    }
    fn load_state(&self, site: &str) -> Result<OnboardStateFile, ConfigError> {
        Ok(self.states.borrow().get(site).cloned().unwrap_or_else(|| OnboardStateFile::new(site, None)))
    }
    fn save_state(&self, st: &OnboardStateFile) -> Result<(), ConfigError> {
        self.states.borrow_mut().insert(st.site.clone(), st.clone());
        Ok(())
    }
}

#[derive(Default)]
pub struct StubApi {
    pub goals_posted: RefCell<Vec<(String, String)>>,
    pub imports_posted: RefCell<usize>,
    pub hits_sent: RefCell<usize>,
    pub sent_paths: RefCell<Vec<String>>,
    pub suppress_views: bool,
    pub allow_write_on_read: bool,
}

impl ApiPort for StubApi {
    fn fetch_counts(&self, _s: &SiteEntry, _d: u32) -> Result<CountsResponse, ApiError> { unimplemented!() }
    fn fetch_views(&self, _s: &SiteEntry, _d: u32) -> Result<ViewsResponse, ApiError> {
        let views = if self.suppress_views {
            vec![ViewRow { day: Some("2026-11-30".into()), at: None, path: Some("/".into()), referrer_host: None }]
        } else {
            self.sent_paths.borrow().iter().map(|p| ViewRow { day: Some("2026-11-30".into()), at: None, path: Some(p.clone()), referrer_host: None }).collect()
        };
        Ok(ViewsResponse { from: "2026-11-30".into(), truncated: false, views })
    }
    fn fetch_privacy(&self, _s: &SiteEntry) -> Result<PrivacyResponse, ApiError> { Ok(PrivacyResponse { config: PrivacyConfigDto { raw_ip_opt_in: false }, rows: vec![] }) }
    fn fetch_health(&self, _s: &SiteEntry) -> Result<Option<WorkerHealthResponse>, ApiError> { Ok(None) }
    fn fetch_posts(&self, _s: &SiteEntry, _p: Option<&str>) -> Result<PostsResponse, ApiError> { unimplemented!() }
    fn post_goal(&self, s: &SiteEntry, g: &GoalDef, k: &str) -> Result<serde_json::Value, ApiError> {
        self.goals_posted.borrow_mut().push((s.write_or_read_token().expose().into(), k.into()));
        Ok(serde_json::json!({ "goal": g }))
    }
    fn post_import(&self, _s: &SiteEntry, _src: ImportSource, rows: &[ImportRow], _k: &str) -> Result<serde_json::Value, ApiError> {
        *self.imports_posted.borrow_mut() += rows.len();
        Ok(serde_json::json!({ "imported": rows.len() }))
    }
    fn send_synthetic_hit(&self, _s: &SiteEntry, _v: &str, p: &str) -> Result<(), ApiError> {
        *self.hits_sent.borrow_mut() += 1;
        self.sent_paths.borrow_mut().push(p.into());
        Ok(())
    }
    fn probe_write_forbidden(&self, s: &SiteEntry) -> Result<bool, ApiError> { Ok(!self.allow_write_on_read && s.write_token.is_none()) }
}

pub struct StubDeploy {
    pub authed: Result<bool, String>,
    pub prereqs: LocalPrereqs,
}
impl DeployPort for StubDeploy {
    fn check_wrangler_auth(&self) -> Result<bool, String> { self.authed.clone() }
    fn run_deploy(&self, _c: Option<&str>) -> Result<String, String> { Ok("Deployed ok".into()) }
    fn check_local_prereqs(&self) -> LocalPrereqs { self.prereqs }
}

pub fn run_raw(args: &[&str], cfg: &MemConfig, api: &StubApi, authed: Result<bool, String>) -> (ExitCode, String) {
    let mut out = BufOut::default();
    let d = StubDeploy { authed, prereqs: LocalPrereqs::default() };
    let c = run_with_all_ports(&s(args), cfg, api, &d, &mut out, 1_796_054_400);
    (c, out.stdout)
}

pub fn run_with_deploy(args: &[&str], cfg: &MemConfig, api: &StubApi, ok: Result<bool, String>) -> (ExitCode, serde_json::Value) {
    let (c, s) = run_raw(args, cfg, api, ok);
    (c, serde_json::from_str(&s).unwrap())
}

pub fn run(args: &[&str], cfg: &MemConfig, api: &StubApi, authed: bool) -> serde_json::Value {
    let (c, j) = run_with_deploy(args, cfg, api, Ok(authed));
    assert_eq!(c, ExitCode::Ok);
    j
}
