//! /api/v1/campaigns: registered /go/ links and bounded 5-field UTM funnel telemetry.
use worker::*;

use crate::days::day_before;
use crate::read::campaigns_calc::{
    CampaignHitAggRow, CampaignLinkSummary, compute_campaigns, parse_query_filters,
};
use crate::s;

pub(super) async fn report(db: &D1Database, q: &impl Fn(&str) -> Option<String>) -> Result<Response> {
    let (params, channel_filter, campaign_filter) = parse_query_filters(q);
    let from = day_before(params.days as i64 - 1);
    let to = day_before(0);

    let links = match db
        .prepare(
            "SELECT channel, slug, target_path, utm_source, utm_medium, utm_campaign, utm_content, utm_term, status, created_at \
             FROM campaign_links ORDER BY created_at DESC, channel ASC, slug ASC LIMIT 200",
        )
        .all()
        .await
    {
        Ok(res) => res.results::<CampaignLinkSummary>().unwrap_or_default(),
        Err(_) => Vec::new(),
    };

    let hits = match db
        .prepare(
            "SELECT path, link_key, utm_source, utm_medium, utm_campaign, utm_content, \
             SUM(edge_clicks) AS edge_clicks, SUM(preview_bots) AS preview_bots, SUM(beacon_visits) AS beacon_visits \
             FROM campaign_hits WHERE day >= ?1 \
             GROUP BY path, link_key, utm_source, utm_medium, utm_campaign, utm_content",
        )
        .bind(&[s(&from)])?
        .all()
        .await
    {
        Ok(res) => res.results::<CampaignHitAggRow>().unwrap_or_default(),
        Err(_) => Vec::new(),
    };

    let body = compute_campaigns(
        &links,
        &hits,
        &from,
        &to,
        params.days,
        channel_filter.as_deref(),
        campaign_filter.as_deref(),
        params.limit,
    );
    Response::from_json(&body)
}
