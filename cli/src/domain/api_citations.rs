use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum CitationState {
    CitedConverting,
    ZeroClickAbsorption,
    TrainingOnly,
    ClaimedOnly,
    ConfirmedNoEdgeRead,
    Quiet,
}

impl CitationState {
    pub fn parse_str(raw: &str) -> Option<Self> {
        match raw.trim() {
            "cited-converting" => Some(Self::CitedConverting),
            "zero-click-absorption" => Some(Self::ZeroClickAbsorption),
            "training-only" => Some(Self::TrainingOnly),
            "claimed-only" => Some(Self::ClaimedOnly),
            "confirmed-no-edge-read" => Some(Self::ConfirmedNoEdgeRead),
            "quiet" => Some(Self::Quiet),
            _ => None,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::CitedConverting => "cited-converting",
            Self::ZeroClickAbsorption => "zero-click-absorption",
            Self::TrainingOnly => "training-only",
            Self::ClaimedOnly => "claimed-only",
            Self::ConfirmedNoEdgeRead => "confirmed-no-edge-read",
            Self::Quiet => "quiet",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum RatioStatus {
    BelowFloor { min_retrieval: u64 },
    Computed { confirmed_per_100_retrieval: u32 },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct EngineCount {
    pub engine: String,
    pub visits: u64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AttributionLedgerMeta {
    pub ranges_vintage: String,
    pub edge_proxy_active: bool,
    pub twin_paths_folded: u64,
    pub causal_lag_days: u32,
    pub claimed_quarantined: u64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PageCitationRow {
    pub canonical_path: String,
    #[serde(default)]
    pub folded_twins: Vec<String>,
    pub verified_retrieval: u64,
    pub verified_training: u64,
    pub verified_unknown: u64,
    pub claimed_reads: u64,
    pub cited_confirmed: u64,
    pub cited_likely_max: u64,
    #[serde(default)]
    pub engines: Vec<EngineCount>,
    pub ratio: RatioStatus,
    pub state: CitationState,
}

/// Payload returned by `GET /api/v1/citations`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CitationsResponse {
    pub from: String,
    pub to: String,
    pub days: u32,
    pub truncated: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub note: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub meta: Option<AttributionLedgerMeta>,
    #[serde(default)]
    pub rows: Vec<PageCitationRow>,
}
