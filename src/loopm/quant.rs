//! Winsorized quantiles over beaconed views. Zeros stay in the sample rate, not the median.
use serde_json::{Value, json};

use super::text::untrusted;

pub const MAX_VISIBLE_MS: u64 = 1_800_000;
pub const READ_FLOOR: u64 = 5;

#[derive(Clone, Debug)]
pub struct Sample {
    pub path: String,
    pub visible_ms: u64,
    pub scroll: u8,
}

pub fn reading_report(samples: &[Sample], days: i64, truncated: bool) -> Value {
    let mut paths: Vec<String> = Vec::new();
    for s in samples {
        if !paths.iter().any(|p| p == &s.path) { paths.push(s.path.clone()); }
    }
    paths.sort();
    let pages: Vec<Value> = paths.into_iter().map(|path| page_json(&path, samples)).collect();
    json!({
        "days": days,
        "cap_ms": MAX_VISIBLE_MS,
        "floor": READ_FLOOR,
        "truncated": truncated,
        "note": "p50 and p75 use engaged views only (visible_ms > 0 or scroll > 0). visible_ms is capped at 30 minutes. Unbeaconed views stay in engaged_sample_pct.",
        "pages": pages,
    })
}

fn page_json(path: &str, samples: &[Sample]) -> Value {
    let rows: Vec<(u64, u8)> = samples.iter().filter(|s| s.path == path).map(|s| (s.visible_ms.min(MAX_VISIBLE_MS), s.scroll.min(100))).collect();
    let total = rows.len() as u64;
    let mut engaged: Vec<(u64, u8)> = rows.iter().copied().filter(|(ms, sc)| *ms > 0 || *sc > 0).collect();
    let engaged_n = engaged.len() as u64;
    let pct = if total == 0 { 0 } else { (engaged_n * 100 / total) as u8 };
    let summary = if engaged_n < READ_FLOOR {
        json!({"status": "below_floor", "min_engaged": READ_FLOOR, "engaged_views": engaged_n})
    } else {
        engaged.sort_by_key(|(ms, _)| *ms);
        let times: Vec<u64> = engaged.iter().map(|(ms, _)| *ms).collect();
        engaged.sort_by_key(|(_, sc)| *sc);
        let scrolls: Vec<u8> = engaged.iter().map(|(_, sc)| *sc).collect();
        let p50_ms = quantile_u64(&times, 50);
        let p50_sc = quantile_u8(&scrolls, 50);
        json!({
            "status": "measured",
            "p50_visible_ms": p50_ms,
            "p75_visible_ms": quantile_u64(&times, 75),
            "p50_scroll_pct": p50_sc,
            "p75_scroll_pct": quantile_u8(&scrolls, 75),
            "posture": posture(p50_ms, p50_sc),
        })
    };
    json!({
        "path": untrusted(path),
        "total_views": total,
        "engaged_views": engaged_n,
        "engaged_sample_pct": pct,
        "summary": summary,
    })
}

fn quantile_u64(sorted: &[u64], p: usize) -> u64 {
    let rank = (p * sorted.len() + 99) / 100;
    sorted[rank.saturating_sub(1).min(sorted.len() - 1)]
}

fn quantile_u8(sorted: &[u8], p: usize) -> u8 {
    let rank = (p * sorted.len() + 99) / 100;
    sorted[rank.saturating_sub(1).min(sorted.len() - 1)]
}

fn posture(p50_ms: u64, p50_scroll: u8) -> &'static str {
    if p50_scroll >= 65 && p50_ms >= 60_000 { "digesting" }
    else if p50_scroll >= 65 && p50_ms < 25_000 { "reference-skim" }
    else if p50_scroll < 35 && p50_ms >= 30_000 { "stalled-high" }
    else if p50_scroll < 35 && p50_ms < 15_000 { "early-exit" }
    else { "moderate-read" }
}

/// Depth for one already-filtered window. Path is ignored; the caller picked the rows.
pub fn depth_point(samples: &[Sample]) -> Value {
    let flat: Vec<Sample> = samples.iter().map(|s| Sample { path: String::new(), visible_ms: s.visible_ms, scroll: s.scroll }).collect();
    page_json("", &flat)["summary"].clone()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn caps_forgotten_tabs_and_keeps_unbeaconed_out_of_the_median() {
        let mut rows = vec![Sample { path: "/a".into(), visible_ms: 0, scroll: 0 }; 3];
        rows.push(Sample { path: "/a".into(), visible_ms: 10_000, scroll: 80 });
        rows.extend((0..4).map(|_| Sample { path: "/a".into(), visible_ms: 9_999_999, scroll: 90 }));
        let page = &reading_report(&rows, 14, false)["pages"][0];
        assert_eq!(page["total_views"], 8);
        assert_eq!(page["engaged_views"], 5);
        assert_eq!(page["engaged_sample_pct"], 62);
        assert_eq!(page["summary"]["p50_visible_ms"], MAX_VISIBLE_MS);
        assert_eq!(page["summary"]["p75_visible_ms"], MAX_VISIBLE_MS);
        assert_eq!(page["summary"]["posture"], "digesting");
        let tiny = reading_report(&[Sample { path: "/b".into(), visible_ms: 5, scroll: 1 }], 7, false);
        assert_eq!(tiny["pages"][0]["summary"]["status"], "below_floor");
    }
}
