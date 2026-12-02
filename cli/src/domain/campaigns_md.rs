use crate::domain::campaigns::{CampaignLinkSummary, CampaignsResponse};
use crate::domain::contract::TextValue;
use crate::domain::sanitize::sanitize_untrusted;

fn clean(text: &str) -> String {
    text.replace('\u{2014}', ", ").replace('\u{2013}', "-")
}

fn cell_untrusted(raw: &str) -> String {
    let val = match sanitize_untrusted(raw) {
        TextValue::Known { known } => known,
        TextValue::Untrusted { untrusted, .. } => untrusted,
    };
    clean(&val).replace('|', "\\|")
}

pub fn render_campaigns_md(res: &CampaignsResponse) -> String {
    let mut lines = vec![
        format!("# Campaigns ({} to {})", res.from, res.to),
        String::new(),
        "Source: live from /api/v1/campaigns.".to_string(),
        String::new(),
    ];
    if res.campaigns.is_empty() {
        lines.push("No campaign hits in this window.".into());
    } else {
        lines.push("| Link | Path | Campaign | Edge Clicks | Preview Bots | Beacon Visits | Landing Rate |".into());
        lines.push("| --- | --- | --- | ---: | ---: | ---: | ---: |".into());
        for r in &res.campaigns {
            let link = if r.link_key.is_empty() { "(organic utm)".into() } else { cell_untrusted(&r.link_key) };
            let cmp = if r.utm_campaign.is_empty() { cell_untrusted(&r.utm_source) } else { cell_untrusted(&r.utm_campaign) };
            let rate = r.landing_rate.map(|v| format!("{:.0}%", v * 100.0)).unwrap_or_else(|| "n/a".into());
            lines.push(format!(
                "| {link} | {} | {cmp} | {} | {} | {} | {rate} |",
                cell_untrusted(&r.path),
                r.edge_clicks,
                r.preview_bots,
                r.beacon_visits
            ));
        }
    }
    clean(&lines.join("\n")) + "\n"
}

pub fn render_links_md(links: &[CampaignLinkSummary]) -> String {
    let mut lines = vec!["# Campaign Links".to_string(), String::new()];
    if links.is_empty() {
        lines.push("No campaign links registered.".into());
    } else {
        lines.push("| Link | Target | Campaign | Status |".into());
        lines.push("| --- | --- | --- | --- |".into());
        for l in links {
            lines.push(format!(
                "| {}/{} | {} | {} | {} |",
                cell_untrusted(&l.channel),
                cell_untrusted(&l.slug),
                cell_untrusted(&l.target_path),
                cell_untrusted(&l.utm_campaign),
                l.status
            ));
        }
    }
    clean(&lines.join("\n")) + "\n"
}
