use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::types::{normalize_segment, normalize_utm_value};

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct CampaignLinkSummary {
    pub channel: String,
    pub slug: String,
    pub target_path: String,
    pub utm_source: String,
    pub utm_medium: String,
    pub utm_campaign: String,
    pub utm_content: String,
    pub utm_term: String,
    pub status: String,
    pub created_at: i64,
}

#[derive(Clone, Debug, PartialEq, Eq, Deserialize)]
pub struct CampaignHitAggRow {
    pub path: String,
    pub link_key: String,
    pub utm_source: String,
    pub utm_medium: String,
    pub utm_campaign: String,
    pub utm_content: String,
    pub edge_clicks: u64,
    pub preview_bots: u64,
    pub beacon_visits: u64,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct CampaignRow {
    pub link_key: String,
    pub path: String,
    pub utm_source: String,
    pub utm_medium: String,
    pub utm_campaign: String,
    pub utm_content: String,
    pub edge_clicks: u64,
    pub preview_bots: u64,
    pub beacon_visits: u64,
    pub landing_rate: Option<f64>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct CampaignsResponse {
    pub from: String,
    pub to: String,
    pub days: u32,
    pub truncated: bool,
    pub links: Vec<CampaignLinkSummary>,
    pub campaigns: Vec<CampaignRow>,
}

pub fn landing_rate(edge_clicks: u64, beacon_visits: u64) -> Option<f64> {
    if edge_clicks == 0 {
        return None;
    }
    let ratio = (beacon_visits.min(edge_clicks) as f64) / (edge_clicks as f64);
    let rounded = (ratio * 10_000.0).round() / 10_000.0;
    rounded.is_finite().then_some(rounded)
}

pub fn matches_channel(link_key: &str, utm_source: &str, filter: Option<&str>) -> bool {
    filter.is_none_or(|ch| link_key.split('/').next() == Some(ch) || utm_source == ch)
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct CampaignQuery {
    pub days: u32,
    pub limit: usize,
}

pub fn parse_query_filters(q: &impl Fn(&str) -> Option<String>) -> (CampaignQuery, Option<String>, Option<String>) {
    let days = q("days").and_then(|v| v.parse::<i64>().ok()).unwrap_or(14).clamp(1, 90) as u32;
    let limit = q("limit").and_then(|v| v.parse::<i64>().ok()).unwrap_or(50).clamp(1, 200) as usize;
    let channel = q("channel").and_then(|v| normalize_segment(&v));
    let campaign = q("campaign").map(|v| normalize_utm_value(&v)).filter(|v| !v.is_empty());
    (CampaignQuery { days, limit }, channel, campaign)
}

pub fn compute_campaigns(
    links: &[CampaignLinkSummary],
    hits: &[CampaignHitAggRow],
    from: &str,
    to: &str,
    days: u32,
    channel_filter: Option<&str>,
    campaign_filter: Option<&str>,
    limit: usize,
) -> CampaignsResponse {
    let filtered_links: Vec<CampaignLinkSummary> = links
        .iter()
        .filter(|l| channel_filter.is_none_or(|ch| l.channel == ch))
        .filter(|l| campaign_filter.is_none_or(|c| l.utm_campaign == c))
        .cloned()
        .collect();

    type Key = (String, String, String, String, String, String);
    let mut map: BTreeMap<Key, (u64, u64, u64)> = BTreeMap::new();
    for h in hits {
        if !matches_channel(&h.link_key, &h.utm_source, channel_filter)
            || campaign_filter.is_some_and(|c| h.utm_campaign != c)
        {
            continue;
        }
        let k = (h.link_key.clone(), h.path.clone(), h.utm_source.clone(), h.utm_medium.clone(), h.utm_campaign.clone(), h.utm_content.clone());
        let entry = map.entry(k).or_insert((0, 0, 0));
        entry.0 += h.edge_clicks;
        entry.1 += h.preview_bots;
        entry.2 += h.beacon_visits;
    }

    let mut campaigns: Vec<CampaignRow> = map
        .into_iter()
        .map(|((link_key, path, utm_source, utm_medium, utm_campaign, utm_content), (e, p, b))| CampaignRow {
            link_key, path, utm_source, utm_medium, utm_campaign, utm_content,
            edge_clicks: e, preview_bots: p, beacon_visits: b, landing_rate: landing_rate(e, b),
        })
        .collect();

    campaigns.sort_by(|a, b| {
        (b.edge_clicks + b.beacon_visits)
            .cmp(&(a.edge_clicks + a.beacon_visits))
            .then_with(|| b.edge_clicks.cmp(&a.edge_clicks))
            .then_with(|| a.link_key.cmp(&b.link_key))
            .then_with(|| a.path.cmp(&b.path))
    });
    let truncated = campaigns.len() > limit;
    campaigns.truncate(limit);

    CampaignsResponse { from: from.into(), to: to.into(), days, truncated, links: filtered_links, campaigns }
}

#[cfg(test)]
#[path = "campaigns_calc_test.rs"]
mod tests;
