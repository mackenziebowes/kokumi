#![allow(dead_code)]

use std::cell::RefCell;
use std::collections::BTreeMap;

use crate::common::{BufOut, s};
use kokumi_cli::adapters::run_with_all_ports;
use kokumi_cli::domain::api::{ApiError, CountsResponse, PostsResponse, ViewsResponse, WorkerHealthResponse};
use kokumi_cli::domain::config::{CliConfig, ConfigError, SiteEntry};
use kokumi_cli::domain::contract::ExitCode;
use kokumi_cli::domain::goals::GoalDef;
use kokumi_cli::domain::import::{ImportRow, ImportSource};
use kokumi_cli::domain::onboard::OnboardStateFile;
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
    fn save_state(&self, state: &OnboardStateFile) -> Result<(), ConfigError> {
        self.states.borrow_mut().insert(state.site.clone(), state.clone());
        Ok(())
    }
}

#[derive(Default)]
pub struct StubApi {
    pub goals_posted: RefCell<Vec<(String, String)>>,
    pub imports_posted: RefCell<usize>,
    pub hits_sent: RefCell<usize>,
}

impl ApiPort for StubApi {
    fn fetch_counts(&self, _s: &SiteEntry, _d: u32) -> Result<CountsResponse, ApiError> { unimplemented!() }
    fn fetch_views(&self, _s: &SiteEntry, _d: u32) -> Result<ViewsResponse, ApiError> {
        Ok(ViewsResponse { from: "2026-11-30".into(), truncated: false, views: vec![] })
    }
    fn fetch_privacy(&self, _s: &SiteEntry) -> Result<PrivacyResponse, ApiError> {
        Ok(PrivacyResponse { config: PrivacyConfigDto { raw_ip_opt_in: false }, rows: vec![] })
    }
    fn fetch_health(&self, _s: &SiteEntry) -> Result<Option<WorkerHealthResponse>, ApiError> { Ok(None) }
    fn fetch_posts(&self, _s: &SiteEntry, _p: Option<&str>) -> Result<PostsResponse, ApiError> { unimplemented!() }
    fn post_goal(&self, site: &SiteEntry, goal: &GoalDef, idem_key: &str) -> Result<serde_json::Value, ApiError> {
        self.goals_posted.borrow_mut().push((site.write_or_read_token().expose().into(), idem_key.into()));
        Ok(serde_json::json!({ "goal": goal }))
    }
    fn post_import(&self, _s: &SiteEntry, _src: ImportSource, rows: &[ImportRow], _k: &str) -> Result<serde_json::Value, ApiError> {
        *self.imports_posted.borrow_mut() += rows.len();
        Ok(serde_json::json!({ "imported": rows.len() }))
    }
    fn send_synthetic_hit(&self, _s: &SiteEntry, _v: &str, _p: &str) -> Result<(), ApiError> {
        *self.hits_sent.borrow_mut() += 1;
        Ok(())
    }
    fn probe_write_forbidden(&self, site: &SiteEntry) -> Result<bool, ApiError> {
        Ok(site.write_token.is_none())
    }
}

pub struct StubDeploy {
    pub authed: bool,
}
impl DeployPort for StubDeploy {
    fn check_wrangler_auth(&self) -> Result<bool, String> { Ok(self.authed) }
    fn run_deploy(&self, _cfg: Option<&str>) -> Result<String, String> { Ok("Deployed ok".into()) }
}

pub fn run(args: &[&str], cfg: &MemConfig, api: &StubApi, authed: bool) -> serde_json::Value {
    let mut out = BufOut::default();
    assert_eq!(run_with_all_ports(&s(args), cfg, api, &StubDeploy { authed }, &mut out, 1_796_054_400), ExitCode::Ok);
    serde_json::from_str(&out.stdout).unwrap()
}
