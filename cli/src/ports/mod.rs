use std::io;

use crate::domain::api::{ApiError, CitationsResponse, CountsResponse, PostsResponse, ViewsResponse, WorkerHealthResponse};
use crate::domain::campaigns::{CampaignWriteRequest, CampaignsResponse};
use crate::domain::config::{CliConfig, ConfigError, SiteEntry};
use crate::domain::goals::GoalDef;
use crate::domain::import::{ImportRow, ImportSource};
use crate::domain::onboard::OnboardStateFile;
use crate::domain::onboard_report::LocalPrereqs;
use crate::domain::privacy::PrivacyResponse;

mod loop_api;
pub use loop_api::LoopApi;

/// Output port separating CLI domain logic from stdio or test buffers.
pub trait OutputPort {
    fn write_stdout(&mut self, text: &str) -> io::Result<()>;
    fn write_stderr(&mut self, text: &str) -> io::Result<()>;
}

/// Configuration and onboarding state persistence port.
pub trait ConfigPort {
    fn load(&self) -> Result<(CliConfig, Vec<String>), ConfigError>;

    fn save(&self, _cfg: &CliConfig) -> Result<(), ConfigError> {
        Err(ConfigError::InvalidJson("ConfigPort::save is not supported by this adapter".into()))
    }

    fn load_state(&self, site: &str) -> Result<OnboardStateFile, ConfigError> {
        Ok(OnboardStateFile::new(site, None))
    }

    fn save_state(&self, _state: &OnboardStateFile) -> Result<(), ConfigError> {
        Ok(())
    }
}

/// Read and write API port for Kokumi Worker endpoints.
pub trait ApiPort: LoopApi {
    fn fetch_counts(&self, site: &SiteEntry, days: u32) -> Result<CountsResponse, ApiError>;
    fn fetch_views(&self, site: &SiteEntry, days: u32) -> Result<ViewsResponse, ApiError>;
    fn fetch_privacy(&self, site: &SiteEntry) -> Result<PrivacyResponse, ApiError>;
    fn fetch_health(&self, site: &SiteEntry) -> Result<Option<WorkerHealthResponse>, ApiError>;
    fn fetch_posts(&self, site: &SiteEntry, path: Option<&str>) -> Result<PostsResponse, ApiError>;

    fn fetch_citations(
        &self,
        _site: &SiteEntry,
        _days: u32,
        _state: Option<&str>,
        _meta: bool,
    ) -> Result<CitationsResponse, ApiError> {
        Err(ApiError::Unreachable("fetch_citations not implemented".into()))
    }

    fn post_goal(&self, _site: &SiteEntry, _goal: &GoalDef, _idem_key: &str) -> Result<serde_json::Value, ApiError> {
        Err(ApiError::Unreachable("post_goal not implemented".into()))
    }

    fn fetch_campaigns(
        &self,
        _site: &SiteEntry,
        _days: u32,
        _channel: Option<&str>,
        _campaign: Option<&str>,
    ) -> Result<CampaignsResponse, ApiError> {
        Err(ApiError::Unreachable("fetch_campaigns not implemented".into()))
    }

    fn post_campaign(
        &self,
        _site: &SiteEntry,
        _payload: &CampaignWriteRequest,
        _idem_key: &str,
    ) -> Result<serde_json::Value, ApiError> {
        Err(ApiError::Unreachable("post_campaign not implemented".into()))
    }

    fn post_import(
        &self,
        _site: &SiteEntry,
        _source: ImportSource,
        _rows: &[ImportRow],
        _idem_key: &str,
    ) -> Result<serde_json::Value, ApiError> {
        Err(ApiError::Unreachable("post_import not implemented".into()))
    }

    fn send_synthetic_hit(&self, _site: &SiteEntry, _view_id: &str, _path: &str) -> Result<(), ApiError> {
        Err(ApiError::Unreachable("send_synthetic_hit not implemented".into()))
    }

    fn probe_write_forbidden(&self, _site: &SiteEntry) -> Result<bool, ApiError> {
        Ok(true)
    }
}

/// Deployment request options for `kokumi deploy`.
#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct DeployRequest {
    pub config_file: Option<String>,
    pub apply_schema: bool,
}

/// Resolved deployment strategy based on config and embedded Worker availability.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum DeployPlan {
    EmbeddedBundle { config_path: String, database_name: Option<String> },
    LocalSource { config_path: Option<String>, database_name: Option<String> },
    MissingBundle { config_path: String },
}

/// Deployment wrapper port (shells out to `wrangler`, never persists CF credentials).
pub trait DeployPort {
    fn check_wrangler_auth(&self) -> Result<bool, String>;
    fn run_deploy(&self, config_file: Option<&str>) -> Result<String, String>;
    fn check_local_prereqs(&self) -> LocalPrereqs {
        LocalPrereqs::default()
    }
    fn resolve_deploy_plan(&self, config_file: Option<&str>) -> Result<DeployPlan, String> {
        Ok(DeployPlan::LocalSource { config_path: config_file.map(Into::into), database_name: None })
    }
    fn run_deploy_request(&self, req: &DeployRequest) -> Result<String, String> {
        self.run_deploy(req.config_file.as_deref())
    }
    fn write_init_config(&self, _path: &str, _content: &str) -> Result<(), String> {
        Ok(())
    }

    fn d1_execute(&self, _sql: &str, _local: bool) -> Result<String, String> {
        Err("this deploy port cannot run D1 commands".into())
    }
}
