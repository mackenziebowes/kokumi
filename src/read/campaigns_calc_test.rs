use super::*;

fn q_from<'a>(pairs: &'a [(&'a str, &'a str)]) -> impl Fn(&str) -> Option<String> + 'a {
    move |k| pairs.iter().find(|(a, _)| *a == k).map(|(_, v)| (*v).to_string())
}

#[test]
fn clamps_days_limit_and_handles_landing_rate_edges() {
    let (q, ch, cmp) = parse_query_filters(&q_from(&[("days", "999"), ("limit", "0"), ("channel", " X "), ("campaign", "Dec Launch")]));
    assert_eq!((q.days, q.limit), (90, 1));
    assert_eq!(ch.as_deref(), Some("x"));
    assert_eq!(cmp.as_deref(), Some("dec-launch"));

    let (d, dc, dcmp) = parse_query_filters(&q_from(&[]));
    assert_eq!((d.days, d.limit, dc, dcmp), (14, 50, None, None));

    assert_eq!(landing_rate(0, 5), None);
    assert_eq!(landing_rate(4, 10), Some(1.0));
    assert_eq!(landing_rate(10, 4), Some(0.4));
    assert_eq!(landing_rate(20, 11), Some(0.55));
}

#[test]
fn filters_and_aggregates_campaign_links_and_hits() {
    let links = vec![
        CampaignLinkSummary {
            channel: "x".into(), slug: "launch".into(), target_path: "/posts/launch".into(),
            utm_source: "x".into(), utm_medium: "social".into(), utm_campaign: "dec".into(),
            utm_content: "thread".into(), utm_term: "".into(), status: "active".into(), created_at: 100,
        },
        CampaignLinkSummary {
            channel: "nl".into(), slug: "issue-1".into(), target_path: "/posts/launch".into(),
            utm_source: "nl".into(), utm_medium: "email".into(), utm_campaign: "weekly".into(),
            utm_content: "".into(), utm_term: "".into(), status: "archived".into(), created_at: 90,
        },
    ];
    let hits = vec![
        CampaignHitAggRow {
            path: "/posts/launch".into(), link_key: "x/launch".into(),
            utm_source: "x".into(), utm_medium: "social".into(), utm_campaign: "dec".into(),
            utm_content: "thread".into(), edge_clicks: 10, preview_bots: 3, beacon_visits: 5,
        },
        CampaignHitAggRow {
            path: "/posts/launch".into(), link_key: "".into(),
            utm_source: "nl".into(), utm_medium: "email".into(), utm_campaign: "weekly".into(),
            utm_content: "".into(), edge_clicks: 0, preview_bots: 0, beacon_visits: 7,
        },
    ];

    let all = compute_campaigns(&links, &hits, "2026-11-19", "2026-12-02", 14, None, None, 50);
    assert_eq!(all.links.len(), 2);
    assert_eq!(all.campaigns.len(), 2);
    assert_eq!(all.campaigns[0].landing_rate, Some(0.5));
    assert_eq!(all.campaigns[1].landing_rate, None);

    let only_x = compute_campaigns(&links, &hits, "2026-11-19", "2026-12-02", 14, Some("x"), Some("dec"), 50);
    assert_eq!(only_x.links.len(), 1);
    assert_eq!(only_x.campaigns.len(), 1);
    assert_eq!(only_x.campaigns[0].preview_bots, 3);
}

#[test]
fn deserializes_shared_dashboard_campaigns_fixture() {
    let raw = include_str!("../../dashboard/fixtures/campaigns.json");
    let parsed: CampaignsResponse = serde_json::from_str(raw).expect("shared campaigns.json");
    assert_eq!(parsed.days, 14);
    assert_eq!(parsed.links.len(), 3);
    assert_eq!(parsed.campaigns.len(), 4);
}
