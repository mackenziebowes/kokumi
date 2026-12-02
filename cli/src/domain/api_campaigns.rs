use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CampaignLinkSummary {
    pub channel: String,
    pub slug: String,
    pub target_path: String,
    #[serde(default)]
    pub utm_source: String,
    #[serde(default)]
    pub utm_medium: String,
    #[serde(default)]
    pub utm_campaign: String,
    #[serde(default)]
    pub utm_content: String,
    #[serde(default)]
    pub utm_term: String,
    pub status: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CampaignRow {
    #[serde(default)]
    pub link_key: String,
    pub path: String,
    #[serde(default)]
    pub utm_source: String,
    #[serde(default)]
    pub utm_medium: String,
    #[serde(default)]
    pub utm_campaign: String,
    #[serde(default)]
    pub utm_content: String,
    pub edge_clicks: u64,
    pub preview_bots: u64,
    pub beacon_visits: u64,
    pub landing_rate: Option<f64>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CampaignsResponse {
    pub from: String,
    pub to: String,
    pub days: u32,
    #[serde(default)]
    pub truncated: bool,
    #[serde(default)]
    pub links: Vec<CampaignLinkSummary>,
    #[serde(default)]
    pub campaigns: Vec<CampaignRow>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct CampaignWriteRequest {
    pub channel: String,
    pub slug: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub target_path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub utm_source: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub utm_medium: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub utm_campaign: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub utm_content: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub utm_term: Option<String>,
    pub status: String,
}
