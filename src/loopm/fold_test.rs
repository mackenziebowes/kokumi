//! Same-visit ladder tests. Visitor keys are an input, never an output.
use super::fold::{Grain, fold};
use super::matcher::{Hit, Matcher, Step};

fn hit(visitor: &str, at: i64, path: &str, component: &str) -> Hit {
    Hit {
        visitor: visitor.into(), at, day: "2026-12-04".into(), path: path.into(),
        ref_tag: "nl".into(), host: "news.ycombinator.com".into(), component: component.into(),
        tool: String::new(), hour: "2026-12-04T08".into(),
    }
}

fn hire() -> Vec<Step> {
    vec![
        Step { label: "arrived".into(), any: vec![Matcher::Page("/offers".into())] },
        Step { label: "engaged".into(), any: vec![Matcher::Component("offers.reply".into())] },
        Step { label: "acted".into(), any: vec![
            Matcher::Mailto("Outcome inquiry".into()),
            Matcher::PagePrefix("/offers/".into()),
        ] },
    ]
}

#[test]
fn counts_ordered_steps_for_one_visit_and_hides_the_key() {
    let hits = vec![
        hit("secret-visitor", 10, "/offers", ""),
        hit("secret-visitor", 10, "/offers", "offers.reply"),
        hit("secret-visitor", 20, "/offers/cadence", ""),
        hit("other", 10, "/offers", ""),
        hit("late", 10, "/blog", ""),
        hit("late", 20, "/offers/cadence", ""),
    ];
    let report = fold(&hits, &hire(), Grain::Day, false);
    assert!(!report.to_string().contains("secret-visitor"));
    assert_eq!(report["steps"][0]["visitors"], 2);
    assert_eq!(report["steps"][1]["visitors"], 1);
    assert_eq!(report["steps"][2]["visitors"], 1);
    assert_eq!(report["steps"][1]["from_previous"]["status"], "below_floor");
    assert_eq!(report["by_arrival"][0]["entry_path"]["untrusted"], "/offers");
}

#[test]
fn twenty_arrivals_produce_a_measured_band() {
    let mut hits = Vec::new();
    for i in 0..20 {
        hits.push(hit(&format!("v{i}"), 10, "/offers", ""));
        if i < 10 { hits.push(hit(&format!("v{i}"), 11, "/offers", "offers.reply")); }
    }
    let report = fold(&hits, &hire(), Grain::Hour, false);
    assert_eq!(report["steps"][1]["from_previous"]["status"], "measured");
    assert_eq!(report["steps"][1]["from_previous"]["per_100"], 50);
    assert_eq!(report["by_time"][0]["bucket"], "2026-12-04T08");
}
