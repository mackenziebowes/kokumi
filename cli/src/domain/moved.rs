use std::collections::{BTreeMap, BTreeSet};

use serde::Serialize;

use crate::domain::api::CountsResponse;
use crate::domain::budget::{DisclosureMode, TokenBudget, trim_to_budget};
use crate::domain::contract::{ConfidenceBand, OmittedSummary, TextValue};
use crate::domain::sanitize::{classify_referrer, sanitize_untrusted};
use crate::domain::window::{BaselineMode, SinceWindow, evaluate_window, pct_change};

pub const DEFAULT_MOVED_LIMIT: usize = 20;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct MovedItem {
    pub page: TextValue,
    pub metric: &'static str,
    pub now: u64,
    pub median: u64,
    pub change_pct: i64,
    pub band: ConfidenceBand,
    pub meaning: String,
    pub source: TextValue,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub raw_ref_tags: Vec<TextValue>,
}

pub struct MovedResult {
    pub items: Vec<MovedItem>,
    pub omitted: Option<OmittedSummary>,
    pub warnings: Vec<String>,
    pub until: String,
}

/// Compute page view deltas with completed-day targeting, zero-filled medians, `--raw`, and `--budget`.
pub fn compute_moved(
    counts: &CountsResponse,
    since: &SinceWindow,
    now_epoch_secs: i64,
    include_all: bool,
    mode: DisclosureMode,
    budget: Option<TokenBudget>,
) -> MovedResult {
    let mut by_path: BTreeMap<&str, BTreeMap<&str, u64>> = BTreeMap::new();
    let mut refs: BTreeMap<(&str, &str), BTreeMap<&str, u64>> = BTreeMap::new();
    let mut tags: BTreeMap<&str, BTreeSet<&str>> = BTreeMap::new();

    for row in &counts.beacon_by_day {
        *by_path.entry(&row.path).or_default().entry(&row.day).or_insert(0) += row.n;
        let host = row.referrer_host.as_deref().unwrap_or("");
        *refs.entry((&row.path, &row.day)).or_default().entry(host).or_insert(0) += row.n;
        if mode == DisclosureMode::Raw
            && let Some(tag) = row.ref_tag.as_deref().filter(|t| !t.is_empty())
        {
            tags.entry(&row.path).or_default().insert(tag);
        }
    }

    let baseline_mode = since.baseline_mode(now_epoch_secs);
    let until = match &baseline_mode {
        BaselineMode::CompletedYesterday { target_day, .. } | BaselineMode::ExactDate { day: target_day } => target_day.clone(),
        BaselineMode::RollingNDays { cur_end, .. } => cur_end.clone(),
    };
    if by_path.is_empty() {
        return MovedResult { items: vec![], omitted: None, warnings: vec!["No beacon_by_day rows returned.".into()], until };
    }

    let (mut ranked, mut omitted_count) = (Vec::new(), 0usize);
    for (path, days_map) in by_path {
        let (now, median, label) = evaluate_window(&baseline_mode, &counts.from, &days_map);
        let change_pct = pct_change(now, median);
        if !include_all && !((now >= 5 || median >= 5) && change_pct.abs() >= 20) {
            omitted_count += 1;
            continue;
        }
        let top_host = refs.get(&(path, label)).and_then(|m| m.iter().max_by_key(|(_, n)| *n).map(|(h, _)| *h)).unwrap_or("");
        let dir = if change_pct >= 0 { "up" } else { "down" };
        let meaning = if median == 0 {
            format!("{now} views on {label} (new vs baseline).")
        } else {
            format!("Views {dir} {}% vs baseline ({now} vs {median}) on {label}.", change_pct.abs())
        };
        let raw_ref_tags = if mode == DisclosureMode::Raw {
            tags.get(path).map(|s| s.iter().take(10).map(|t| sanitize_untrusted(t)).collect()).unwrap_or_default()
        } else {
            vec![]
        };
        ranked.push((now.abs_diff(median), MovedItem {
            page: sanitize_untrusted(path), metric: "views", now, median, change_pct,
            band: ConfidenceBand::LikelyPerson, meaning, source: classify_referrer(top_host), raw_ref_tags,
        }));
    }

    ranked.sort_by(|a, b| b.0.cmp(&a.0).then_with(|| b.1.now.cmp(&a.1.now)));
    let mut items: Vec<MovedItem> = ranked.into_iter().map(|(_, i)| i).collect();
    if !include_all && items.len() > DEFAULT_MOVED_LIMIT {
        omitted_count += items.len() - DEFAULT_MOVED_LIMIT;
        items.truncate(DEFAULT_MOVED_LIMIT);
    }
    if let Some(b) = budget {
        let (kept, trimmed) = trim_to_budget(80, items, b);
        items = kept;
        omitted_count += trimmed;
    }
    let omitted = (omitted_count > 0).then(|| OmittedSummary {
        count: omitted_count,
        why: "filtered by threshold, top-20 cap, or --budget".into(),
        get: format!("kokumi moved --since {} --all", since.label()),
    });
    MovedResult { items, omitted, warnings: vec![], until }
}
