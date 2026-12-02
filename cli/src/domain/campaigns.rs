use serde::Serialize;

pub use crate::domain::api_campaigns::{
    CampaignLinkSummary, CampaignRow, CampaignWriteRequest, CampaignsResponse,
};
use crate::domain::budget::{TokenBudget, estimate_tokens, trim_to_budget};
use crate::domain::contract::{OmittedSummary, TextValue};
use crate::domain::sanitize::sanitize_untrusted;
use crate::domain::window::SinceWindow;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct SanitizedLink {
    pub channel: TextValue,
    pub slug: TextValue,
    pub target_path: TextValue,
    pub utm_source: TextValue,
    pub utm_medium: TextValue,
    pub utm_campaign: TextValue,
    pub utm_content: TextValue,
    pub utm_term: TextValue,
    pub status: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct SanitizedCampaignRow {
    pub link_key: TextValue,
    pub path: TextValue,
    pub utm_source: TextValue,
    pub utm_medium: TextValue,
    pub utm_campaign: TextValue,
    pub utm_content: TextValue,
    pub edge_clicks: u64,
    pub preview_bots: u64,
    pub beacon_visits: u64,
    pub landing_rate: Option<f64>,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct SanitizedCampaignsReport {
    pub from: String,
    pub to: String,
    pub days: u32,
    pub truncated: bool,
    pub rows: Vec<SanitizedCampaignRow>,
}

pub fn parse_channel_slug(raw: &str) -> Result<(String, String), &'static str> {
    let trimmed = raw.trim();
    let Some((ch, slug)) = trimmed.split_once('/') else {
        return Err("link must be `<channel>/<slug>`");
    };
    let ok = |s: &str| {
        let low = s.to_ascii_lowercase();
        !low.is_empty()
            && low.len() <= 40
            && low.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'_' || b == b'-')
    };
    if ok(ch) && ok(slug) {
        Ok((ch.to_ascii_lowercase(), slug.to_ascii_lowercase()))
    } else {
        Err("channel and slug must be 1..=40 chars [a-z0-9_-]")
    }
}

pub fn sanitize_link(l: CampaignLinkSummary) -> SanitizedLink {
    SanitizedLink {
        channel: sanitize_untrusted(&l.channel),
        slug: sanitize_untrusted(&l.slug),
        target_path: sanitize_untrusted(&l.target_path),
        utm_source: sanitize_untrusted(&l.utm_source),
        utm_medium: sanitize_untrusted(&l.utm_medium),
        utm_campaign: sanitize_untrusted(&l.utm_campaign),
        utm_content: sanitize_untrusted(&l.utm_content),
        utm_term: sanitize_untrusted(&l.utm_term),
        status: l.status,
        created_at: l.created_at,
    }
}

pub fn sanitize_campaigns_report(
    res: CampaignsResponse,
    since: &SinceWindow,
    budget: Option<TokenBudget>,
) -> (SanitizedCampaignsReport, Option<OmittedSummary>) {
    let rows: Vec<SanitizedCampaignRow> = res
        .campaigns
        .into_iter()
        .map(|r| SanitizedCampaignRow {
            link_key: sanitize_untrusted(&r.link_key),
            path: sanitize_untrusted(&r.path),
            utm_source: sanitize_untrusted(&r.utm_source),
            utm_medium: sanitize_untrusted(&r.utm_medium),
            utm_campaign: sanitize_untrusted(&r.utm_campaign),
            utm_content: sanitize_untrusted(&r.utm_content),
            edge_clicks: r.edge_clicks,
            preview_bots: r.preview_bots,
            beacon_visits: r.beacon_visits,
            landing_rate: r.landing_rate,
        })
        .collect();
    let (kept, omitted) = if let Some(b) = budget {
        let overhead = estimate_tokens(&serde_json::json!({ "from": res.from, "to": res.to, "days": res.days })) + 48;
        let (k, count) = trim_to_budget(overhead, rows, b);
        let summary = (count > 0).then(|| OmittedSummary {
            count,
            why: format!("trimmed {count} rows to fit --budget {}", b.max_tokens),
            get: format!("kokumi campaigns --since {} --channel <ch>", since.label()),
        });
        (k, summary)
    } else {
        (rows, None)
    };
    let report = SanitizedCampaignsReport {
        from: res.from,
        to: res.to,
        days: res.days,
        truncated: res.truncated || omitted.is_some(),
        rows: kept,
    };
    (report, omitted)
}
