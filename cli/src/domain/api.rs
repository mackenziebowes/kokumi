use serde::Deserialize;

pub use crate::domain::api_citations::{
    AttributionLedgerMeta, CitationState, CitationsResponse, EngineCount, PageCitationRow,
    RatioStatus,
};
use crate::domain::limits::LimitSnapshot;

/// Payload returned by `GET /api/v1/counts`.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct CountsResponse {
    pub from: String,
    #[serde(default)]
    pub edge: Vec<EdgeRow>,
    #[serde(default)]
    pub beacon: Vec<BeaconRow>,
    #[serde(default)]
    pub beacon_by_day: Vec<BeaconDayRow>,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct EdgeRow {
    pub path: String,
    pub kind: String,
    #[serde(rename = "ref")]
    pub ref_tag: Option<String>,
    pub referrer_host: Option<String>,
    pub audience: String,
    pub operator: Option<String>,
    pub product: Option<String>,
    pub n: u64,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct BeaconRow {
    pub path: String,
    #[serde(rename = "ref")]
    pub ref_tag: Option<String>,
    pub referrer_host: Option<String>,
    pub n: u64,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct BeaconDayRow {
    pub day: String,
    pub path: String,
    #[serde(rename = "ref")]
    pub ref_tag: Option<String>,
    pub referrer_host: Option<String>,
    pub n: u64,
}

/// Payload returned by `GET /api/v1/views`.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct ViewsResponse {
    pub from: String,
    pub truncated: bool,
    #[serde(default)]
    pub views: Vec<ViewRow>,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct ViewRow {
    pub day: Option<String>,
    pub at: Option<serde_json::Value>,
    pub path: Option<String>,
    pub referrer_host: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct CanaryReport {
    pub ok: bool,
    pub checked: usize,
    #[serde(default)]
    pub failures: Vec<String>,
}

/// Payload returned by `GET /api/v1/health`.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct WorkerHealthResponse {
    pub canary: CanaryReport,
    #[serde(default)]
    pub limits: Option<LimitSnapshot>,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct PostRow {
    pub path: String,
    pub title: Option<String>,
    pub published_at: Option<String>,
    pub label: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct PostsResponse {
    #[serde(default)]
    pub posts: Vec<PostRow>,
    #[serde(default)]
    pub truncated: bool,
}

/// HTTP and decode errors returned by `ApiPort`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ApiError {
    Unauthorized,
    ForbiddenScope,
    RateLimited,
    HttpStatus { status: u16, body: String },
    Unreachable(String),
    Decode(String),
}
