use crate::adapters::http_curl::CurlApiAdapter;
use crate::adapters::http_curl_write::{parse_write_resp, post_json};
use crate::adapters::http_util::percent_encode;
use crate::domain::api::ApiError;
use crate::domain::campaigns::{CampaignWriteRequest, CampaignsResponse};
use crate::domain::config::SiteEntry;

pub fn fetch_campaigns(
    adapter: &CurlApiAdapter,
    site: &SiteEntry,
    days: u32,
    channel: Option<&str>,
    campaign: Option<&str>,
) -> Result<CampaignsResponse, ApiError> {
    let mut q = format!("/api/v1/campaigns?days={}", days.clamp(1, 90));
    if let Some(ch) = channel.filter(|s| !s.is_empty()) {
        q.push_str(&format!("&channel={}", percent_encode(ch)));
    }
    if let Some(c) = campaign.filter(|s| !s.is_empty()) {
        q.push_str(&format!("&campaign={}", percent_encode(c)));
    }
    adapter.get_json(site, &q)
}

pub fn post_campaign(
    site: &SiteEntry,
    payload: &CampaignWriteRequest,
    idem_key: &str,
) -> Result<serde_json::Value, ApiError> {
    let tok = if payload.status == "archived" { site.write_or_read_token() } else { site.config_bearer() }.expose();
    let (status, body) = post_json(&site.url, "/api/v1/campaigns", Some(tok), Some(idem_key), payload)?;
    parse_write_resp(status, &body)
}
