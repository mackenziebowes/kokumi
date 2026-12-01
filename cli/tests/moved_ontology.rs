use kokumi_cli::domain::api::{BeaconDayRow, CountsResponse};
use kokumi_cli::domain::budget::{DisclosureMode, TokenBudget};
use kokumi_cli::domain::contract::TextValue;
use kokumi_cli::domain::moved::compute_moved;
use kokumi_cli::domain::window::SinceWindow;

fn row(day: &str, path: &str, host: &str, tag: Option<&str>, n: u64) -> BeaconDayRow {
    BeaconDayRow { day: day.into(), path: path.into(), ref_tag: tag.map(String::from), referrer_host: Some(host.into()), n }
}

#[test]
fn excludes_partial_today_and_zero_fills_dormant_days() {
    let now = 1_796_054_400; // 2026-11-30T16:00:00Z -> yesterday = 2026-11-29
    let counts = CountsResponse {
        from: "2026-11-25".into(),
        edge: vec![],
        beacon: vec![],
        beacon_by_day: vec![
            row("2026-11-28", "/revived", "x.com", None, 10),
            row("2026-11-29", "/revived", "x.com", None, 40),
            row("2026-11-30", "/revived", "x.com", None, 1), // partial today ignored!
        ],
    };
    let res = compute_moved(&counts, &SinceWindow::Yesterday, now, false, DisclosureMode::Aggregated, None);
    assert_eq!(res.until, "2026-11-29");
    assert_eq!(res.items.len(), 1);
    assert_eq!(res.items[0].now, 40);
    // 25, 26, 27 had 0; 28 had 10 -> sorted [0,0,0,10] -> median 0
    assert_eq!(res.items[0].median, 0);
}

#[test]
fn rolling_7d_compares_weeks_and_raw_budget_work_together() {
    let now = 1_796_054_400; // today = 2026-11-30; cur = Nov 23..29, prev = Nov 16..22
    let mut rows = vec![
        row("2026-11-18", "/a", "x.com", Some("utm\u{202E}_bad"), 10),
        row("2026-11-25", "/a", "x.com", Some("utm\u{202E}_bad"), 50),
    ];
    for i in 0..8 {
        rows.push(row("2026-11-25", &format!("/p{i}"), "x.com", None, 30 + i as u64));
    }
    let counts = CountsResponse { from: "2026-11-16".into(), edge: vec![], beacon: vec![], beacon_by_day: rows };
    let res = compute_moved(&counts, &SinceWindow::Days(7), now, false, DisclosureMode::Raw, Some(TokenBudget { max_tokens: 240 }));
    assert!(res.items.len() < 9);
    assert!(res.omitted.unwrap().count > 0);
    let a = res.items.iter().find(|i| i.page == TextValue::untrusted("/a", false)).unwrap();
    assert_eq!((a.now, a.median), (50, 10));
    assert_eq!(a.raw_ref_tags, vec![TextValue::untrusted("utm_bad", false)]);
}
