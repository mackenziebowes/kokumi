use crate::domain::api::ApiError;
use crate::domain::config::SiteEntry;

/// Goal, link, marker, reading, and ladder calls. Defaults fail so test stubs stay small.
pub trait LoopApi {
    fn post_ladder(&self, _site: &SiteEntry, _body: &serde_json::Value, _idem_key: &str) -> Result<serde_json::Value, ApiError> {
        Err(ApiError::Unreachable("post_ladder not implemented".into()))
    }
    fn post_marker(&self, _site: &SiteEntry, _body: &serde_json::Value, _idem_key: &str) -> Result<serde_json::Value, ApiError> {
        Err(ApiError::Unreachable("post_marker not implemented".into()))
    }
    fn fetch_reading(&self, _site: &SiteEntry, _days: u32, _path: Option<&str>) -> Result<serde_json::Value, ApiError> {
        Err(ApiError::Unreachable("fetch_reading not implemented".into()))
    }
    fn fetch_ladder(&self, _site: &SiteEntry, _name: &str, _days: u32, _grain: &str) -> Result<serde_json::Value, ApiError> {
        Err(ApiError::Unreachable("fetch_ladder not implemented".into()))
    }
    fn fetch_since(&self, _site: &SiteEntry, _marker: &str, _ladder: Option<&str>) -> Result<serde_json::Value, ApiError> {
        Err(ApiError::Unreachable("fetch_since not implemented".into()))
    }
    fn fetch_markers(&self, _site: &SiteEntry) -> Result<serde_json::Value, ApiError> {
        Err(ApiError::Unreachable("fetch_markers not implemented".into()))
    }
    fn fetch_campaign_links(&self, _site: &SiteEntry) -> Result<serde_json::Value, ApiError> {
        Err(ApiError::Unreachable("fetch_campaign_links not implemented".into()))
    }
}
