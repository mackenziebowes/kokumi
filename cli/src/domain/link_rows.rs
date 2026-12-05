use crate::domain::campaigns::CampaignLinkSummary;

pub fn link_rows(body: &serde_json::Value, channel: &Option<String>) -> Vec<CampaignLinkSummary> {
    let Some(rows) = body.get("links").and_then(|v| v.as_array()) else { return vec![] };
    rows.iter().filter_map(|v| {
        let channel_name = v.get("channel")?.as_str()?.to_string();
        if channel.as_ref().is_some_and(|c| c != &channel_name) { return None; }
        Some(CampaignLinkSummary {
            channel: channel_name,
            slug: v.get("slug")?.as_str()?.into(),
            target_path: v.get("target_path")?.as_str()?.into(),
            utm_source: text(v, "utm_source"),
            utm_medium: text(v, "utm_medium"),
            utm_campaign: text(v, "utm_campaign"),
            utm_content: text(v, "utm_content"),
            utm_term: text(v, "utm_term"),
            status: text(v, "status"),
            created_at: v.get("created_at").and_then(|n| n.as_i64().or_else(|| n.as_f64().map(|f| f as i64))).unwrap_or(0),
        })
    }).collect()
}

fn text(v: &serde_json::Value, key: &str) -> String {
    v.get(key).and_then(|s| s.as_str()).unwrap_or("").into()
}
