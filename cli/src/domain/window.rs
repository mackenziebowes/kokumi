use std::collections::BTreeMap;

use crate::domain::time::{add_days, days_between, format_utc_day};

/// Comparison window parsed from `--since`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SinceWindow {
    Yesterday,
    Days(u32),
    Date(String),
}

/// Explicit baseline strategy eliminating partial-day and sparse-day biases.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum BaselineMode {
    CompletedYesterday { today_utc: String, target_day: String },
    RollingNDays { days: u32, today_utc: String, cur_start: String, cur_end: String, prev_start: String, prev_end: String },
    ExactDate { day: String },
}

impl SinceWindow {
    pub fn api_days(&self) -> u32 {
        match self {
            Self::Yesterday => 14,
            Self::Days(d) => (d * 2 + 1).clamp(3, 365),
            Self::Date(_) => 30,
        }
    }

    pub fn label(&self) -> String {
        match self {
            Self::Yesterday => "yesterday".to_string(),
            Self::Days(d) => format!("{d}d"),
            Self::Date(d) => d.clone(),
        }
    }

    pub fn baseline_mode(&self, now_epoch_secs: i64) -> BaselineMode {
        let today = format_utc_day(now_epoch_secs);
        match self {
            Self::Yesterday => {
                let target = add_days(&today, -1).unwrap_or_else(|| today.clone());
                BaselineMode::CompletedYesterday { today_utc: today, target_day: target }
            }
            Self::Days(d) => {
                let days = (*d).max(1);
                let cur_end = add_days(&today, -1).unwrap_or_else(|| today.clone());
                let cur_start = add_days(&today, -(days as i64)).unwrap_or_else(|| cur_end.clone());
                let prev_end = add_days(&cur_start, -1).unwrap_or_else(|| cur_start.clone());
                let prev_start = add_days(&cur_start, -(days as i64)).unwrap_or_else(|| prev_end.clone());
                BaselineMode::RollingNDays { days, today_utc: today, cur_start, cur_end, prev_start, prev_end }
            }
            Self::Date(day) => BaselineMode::ExactDate { day: day.clone() },
        }
    }
}

/// Compute integer median of a slice in place.
pub fn median_u64(values: &mut [u64]) -> u64 {
    if values.is_empty() { return 0; }
    values.sort_unstable();
    let mid = values.len() / 2;
    if values.len() % 2 == 1 { values[mid] } else { (values[mid - 1] + values[mid]) / 2 }
}

/// Compute signed percentage delta relative to a baseline.
pub fn pct_change(now: u64, baseline: u64) -> i64 {
    if baseline == 0 { return if now > 0 { 100 } else { 0 }; }
    ((now as i128 - baseline as i128) * 100 / baseline as i128) as i64
}

/// Evaluate `(now, baseline, target_day_label)` for one page under a `BaselineMode`.
pub fn evaluate_window<'a>(
    mode: &'a BaselineMode,
    counts_from: &str,
    days_map: &BTreeMap<&str, u64>,
) -> (u64, u64, &'a str) {
    match mode {
        BaselineMode::CompletedYesterday { target_day, .. } | BaselineMode::ExactDate { day: target_day } => {
            let now = days_map.get(target_day.as_str()).copied().unwrap_or(0);
            let end = add_days(target_day, -1).unwrap_or_else(|| target_day.clone());
            let mut prior: Vec<u64> = days_between(counts_from, &end)
                .iter()
                .map(|d| days_map.get(d.as_str()).copied().unwrap_or(0))
                .collect();
            (now, median_u64(&mut prior), target_day.as_str())
        }
        BaselineMode::RollingNDays { cur_start, cur_end, prev_start, prev_end, .. } => {
            let sum = |a: &str, b: &str| days_map.iter().filter(|(d, _)| **d >= a && **d <= b).map(|(_, n)| *n).sum();
            (sum(cur_start, cur_end), sum(prev_start, prev_end), cur_end.as_str())
        }
    }
}
