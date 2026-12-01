use std::collections::BTreeMap;

use serde::Serialize;

use crate::domain::api::{CountsResponse, PostRow};
use crate::domain::contract::{ConfidenceBand, TextValue};
use crate::domain::sanitize::sanitize_untrusted;
use crate::domain::time::{add_days, days_between, format_utc_day};
use crate::domain::window::{median_u64, pct_change};

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "state", rename_all = "kebab-case")]
pub enum Checkpoint {
    Undated { name: &'static str },
    Pending { name: &'static str, day: String },
    Outside { name: &'static str, day: String },
    Counted { name: &'static str, day: String, people: u64, median: u64, change_pct: i64, band: ConfidenceBand },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct PostScorecard {
    pub path: TextValue,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title: Option<TextValue>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub published_at: Option<String>,
    pub site_daily_median: u64,
    pub checkpoints: Vec<Checkpoint>,
    pub meaning: String,
}

/// Resolve a slug or path against `posts` (`exact`, `/slug`, or `*/slug`).
pub fn resolve_post<'a>(posts: &'a [PostRow], slug: &str) -> Result<&'a PostRow, String> {
    let trimmed = slug.trim();
    let with_slash = if trimmed.starts_with('/') { trimmed.to_string() } else { format!("/{trimmed}") };
    if let Some(exact) = posts.iter().find(|p| p.path == trimmed || p.path == with_slash) {
        return Ok(exact);
    }
    let suffix = format!("/{}", trimmed.trim_start_matches('/'));
    let matches: Vec<&PostRow> = posts.iter().filter(|p| p.path.ends_with(&suffix)).collect();
    match matches.as_slice() {
        [one] => Ok(one),
        [] => Err(format!("No post matching `{slug}` found in `/api/v1/posts`.")),
        many => Err(format!("Slug `{slug}` matched {} posts; pass full path (e.g. `{}`).", many.len(), many[0].path)),
    }
}

fn site_median_and_post_days(post_path: &str, counts: &CountsResponse, today: &str) -> (u64, BTreeMap<String, u64>) {
    let mut site_by_day: BTreeMap<&str, u64> = BTreeMap::new();
    let mut post_by_day: BTreeMap<String, u64> = BTreeMap::new();
    for r in &counts.beacon_by_day {
        *site_by_day.entry(&r.day).or_insert(0) += r.n;
        if r.path == post_path {
            *post_by_day.entry(r.day.clone()).or_insert(0) += r.n;
        }
    }
    let yesterday = add_days(today, -1).unwrap_or_else(|| today.into());
    let mut full_days: Vec<u64> = days_between(&counts.from, &yesterday)
        .iter()
        .map(|d| site_by_day.get(d.as_str()).copied().unwrap_or(0))
        .collect();
    (median_u64(&mut full_days), post_by_day)
}

/// Score a post at day 1 (+0), day 7 (+6), and day 30 (+29) against the site's completed-day median.
pub fn score_post(post: &PostRow, counts: &CountsResponse, now_epoch_secs: i64) -> PostScorecard {
    let today = format_utc_day(now_epoch_secs);
    let (site_daily_median, post_by_day) = site_median_and_post_days(&post.path, counts, &today);
    let pub_day = post.published_at.as_deref().and_then(|s| s.get(0..10));

    let specs: [(&'static str, i64); 3] = [("day1", 0), ("day7", 6), ("day30", 29)];
    let checkpoints: Vec<Checkpoint> = specs.into_iter().map(|(name, offset)| {
        let Some(day) = pub_day.and_then(|d| add_days(d, offset)) else {
            return Checkpoint::Undated { name };
        };
        if day >= today {
            return Checkpoint::Pending { name, day };
        }
        if day < counts.from {
            return Checkpoint::Outside { name, day };
        }
        let people = post_by_day.get(&day).copied().unwrap_or(0);
        let change_pct = pct_change(people, site_daily_median);
        Checkpoint::Counted { name, day, people, median: site_daily_median, change_pct, band: ConfidenceBand::LikelyPerson }
    }).collect();

    let summary_parts: Vec<String> = checkpoints.iter().map(|c| match c {
        Checkpoint::Counted { name, people, change_pct, .. } => format!("{name}: {people} ({change_pct:+}% vs median)"),
        Checkpoint::Pending { name, day } => format!("{name}: pending ({day})"),
        Checkpoint::Outside { name, .. } => format!("{name}: outside window"),
        Checkpoint::Undated { name } => format!("{name}: undated"),
    }).collect();

    PostScorecard {
        path: sanitize_untrusted(&post.path),
        title: post.title.as_deref().map(sanitize_untrusted),
        label: post.label.clone(),
        published_at: post.published_at.clone(),
        site_daily_median,
        checkpoints,
        meaning: format!("Site median is {site_daily_median}/day; {}.", summary_parts.join(", ")),
    }
}
