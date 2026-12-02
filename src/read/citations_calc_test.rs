use super::*;
use crate::read::citations_canon::prev_day;
use crate::types::{CitationsResponse, RatioStatus};

fn hit(day: &str, path: &str, kind: &str, aud: &str, prod: &str, n: u64) -> HitAggRow {
    HitAggRow {
        day: day.into(),
        path: path.into(),
        kind: kind.into(),
        audience: aud.into(),
        product: prod.into(),
        n,
    }
}

fn visit(day: &str, path: &str, host: &str, tag: &str, n: u64) -> VisitAggRow {
    VisitAggRow {
        day: day.into(),
        path: path.into(),
        referrer_host: host.into(),
        ref_tag: tag.into(),
        n,
    }
}

#[test]
fn canonical_folds_twins_and_preserves_llms_txt() {
    assert_eq!(canonical_page_path("/index.md", "twin"), "/");
    assert_eq!(canonical_page_path("/blog/post/index.md", "twin"), "/blog/post");
    assert_eq!(canonical_page_path("/blog/post.md", "twin"), "/blog/post");
    assert_eq!(canonical_page_path("/blog/post/", "page"), "/blog/post");
    assert_eq!(canonical_page_path("/llms.txt", "llms.txt"), "/llms.txt");
    assert_eq!(canonical_page_path("/", "page"), "/");
}

#[test]
fn maps_all_eleven_products_to_bot_intent() {
    for p in ["OAI-SearchBot", "ChatGPT-User", "Perplexity-User", "Claude-User", "Claude-SearchBot", "Google-user-triggered"] {
        assert_eq!(bot_intent(p), BotIntent::Retrieval);
    }
    for p in ["GPTBot", "ClaudeBot"] {
        assert_eq!(bot_intent(p), BotIntent::Training);
    }
    for p in ["PerplexityBot", "Googlebot", "Bingbot"] {
        assert_eq!(bot_intent(p), BotIntent::Unknown);
    }
}

#[test]
fn causal_day_bounds_and_month_rollover_never_match_future_reads() {
    assert_eq!(prev_day("2026-12-01").as_deref(), Some("2026-11-30"));
    assert_eq!(prev_day("2026-01-01").as_deref(), Some("2025-12-31"));
    assert_eq!(prev_day("2024-03-01").as_deref(), Some("2024-02-29"));

    // Day 1 direct visit cannot match Day 14 retrieval; Day 0 (2026-11-30) lookback matches Day 1.
    let hits = vec![
        hit("2026-11-30", "/a", "page", "verified-agent", "OAI-SearchBot", 2),
        hit("2026-12-14", "/a", "page", "verified-agent", "ChatGPT-User", 9),
    ];
    let visits = vec![
        visit("2026-12-01", "/a", "", "", 5),
    ];
    let res = compute_citations(&hits, &visits, "2026-12-01", "2026-12-14", 14, "2026-10-17", true, None, 50);
    assert_eq!(res.rows.len(), 1);
    assert_eq!(res.rows[0].verified_retrieval, 9);
    assert_eq!(res.rows[0].cited_likely_max, 2);
}

#[test]
fn ratio_floor_claimed_quarantine_and_cors_note_work() {
    let hits = vec![
        hit("2026-12-01", "/below", "page", "verified-agent", "OAI-SearchBot", 4),
        hit("2026-12-01", "/below.md", "twin", "verified-agent", "GPTBot", 3),
        hit("2026-12-01", "/spoof", "page", "claimed-agent", "OAI-SearchBot", 10),
    ];
    let visits = vec![
        visit("2026-12-01", "/below", "chatgpt.com", "chatgpt-com", 2),
        visit("2026-12-01", "/spoof", "", "", 5),
    ];
    let res = compute_citations(&hits, &visits, "2026-12-01", "2026-12-14", 14, "2026-10-17", true, None, 50);
    let below = res.rows.iter().find(|r| r.canonical_path == "/below").unwrap();
    assert_eq!(below.ratio, RatioStatus::BelowFloor { min_retrieval: 5 });
    assert_eq!(below.state, CitationState::CitedConverting);
    assert_eq!(below.folded_twins, vec!["/below.md"]);
    assert_eq!(below.verified_training, 3);

    let spoof = res.rows.iter().find(|r| r.canonical_path == "/spoof").unwrap();
    assert_eq!(spoof.state, CitationState::ClaimedOnly);
    assert_eq!(spoof.cited_likely_max, 0);
    assert_eq!(res.meta.as_ref().unwrap().claimed_quarantined, 10);
    assert_eq!(res.meta.as_ref().unwrap().twin_paths_folded, 1);

    let cors = compute_citations(&[], &[visit("2026-12-01", "/c", "chatgpt.com", "", 1)], "2026-12-01", "2026-12-14", 14, "2026-10-17", false, None, 50);
    assert!(cors.meta.is_none());
    assert_eq!(cors.note.as_deref(), Some("CORS-only mode: edge AI reads require Cloudflare proxy"));
    assert_eq!(cors.rows[0].state, CitationState::ConfirmedNoEdgeRead);
}

#[test]
fn deserializes_shared_dashboard_fixture() {
    let raw = include_str!("../../dashboard/fixtures/citations.json");
    let parsed: CitationsResponse = serde_json::from_str(raw).unwrap();
    assert_eq!(parsed.days, 14);
    assert_eq!(parsed.rows.len(), 6);
    assert!(parsed.meta.is_some());
    assert_eq!(parsed.rows[0].state, CitationState::CitedConverting);
    assert_eq!(parsed.rows[1].state, CitationState::ZeroClickAbsorption);
    assert_eq!(parsed.rows[2].state, CitationState::TrainingOnly);
    assert_eq!(parsed.rows[3].state, CitationState::ClaimedOnly);
    assert_eq!(parsed.rows[4].state, CitationState::ConfirmedNoEdgeRead);
    assert_eq!(parsed.rows[5].state, CitationState::Quiet);
}
