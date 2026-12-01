use serde::Serialize;

use crate::domain::api::{CanaryReport, CountsResponse, ViewsResponse};
use crate::domain::contract::ExitCode;
use crate::domain::limits::{LimitSnapshot, evaluate_limits};
use crate::domain::time::parse_epoch_secs;

/// Explicit state machine for beacon, cost-guard, canary, and data health.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum HealthState {
    Healthy,
    QuietSite,
    StaleBeacon,
    NoBeacons,
    CanaryDrift,
    TruncatedData,
    NearLimit,
    LimitExhausted,
    WriteDropDetected,
}

/// Output payload for `kokumi health`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct HealthData {
    pub state: HealthState,
    pub last_beacon_at: Option<i64>,
    pub hours_since_last: Option<u64>,
    pub recent_views: usize,
    pub browser_edge_hits: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub canary_ok: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub limits: Option<LimitSnapshot>,
    pub truncated: bool,
    pub meaning: String,
}

fn build(
    state: HealthState,
    last_beacon_at: Option<i64>,
    hours_since_last: Option<u64>,
    views: &ViewsResponse,
    browser_edge_hits: u64,
    canary_ok: Option<bool>,
    limits: Option<&LimitSnapshot>,
    meaning: String,
) -> HealthData {
    HealthData {
        state, last_beacon_at, hours_since_last, recent_views: views.views.len(),
        browser_edge_hits, canary_ok, limits: limits.cloned(), truncated: views.truncated, meaning,
    }
}

/// Evaluate cost guards (ExitCode 5), write drops, classifier canary, beacon freshness, and API truncation.
pub fn evaluate_health(
    views: &ViewsResponse,
    counts: &CountsResponse,
    canary: Option<&CanaryReport>,
    limits: Option<&LimitSnapshot>,
    now_epoch_secs: i64,
    stale_after_hours: u64,
) -> (HealthData, ExitCode, Vec<String>) {
    let mut warnings = Vec::new();
    if views.truncated {
        warnings.push("Views response hit the 5,000-row API cap (truncated: true).".into());
    }
    let edge_hits: u64 = counts.edge.iter().filter(|r| r.audience == "unconfirmed-browser").map(|r| r.n).sum();
    let last_at = views.views.iter().filter_map(|v| v.at.as_ref().and_then(parse_epoch_secs)).max();
    let canary_ok = canary.map(|c| c.ok);
    let hours_opt = last_at.map(|l| ((now_epoch_secs - l).max(0) as u64) / 3600);

    if let Some((state, code, msg)) = limits.and_then(evaluate_limits) {
        return (build(state, last_at, hours_opt, views, edge_hits, canary_ok, limits, msg), code, warnings);
    }

    if let Some(c) = canary.filter(|c| !c.ok) {
        let msg = format!("Classifier canary failed ({} issue(s)): {}", c.failures.len(), c.failures.join("; "));
        return (build(HealthState::CanaryDrift, last_at, hours_opt, views, edge_hits, canary_ok, limits, msg), ExitCode::HealthAlert, warnings);
    }

    let Some(last) = last_at else {
        let (state, code, meaning) = if edge_hits == 0 {
            (HealthState::QuietSite, ExitCode::Ok, "No recent browser edge hits or page beacons; site appears quiet.".into())
        } else {
            (HealthState::NoBeacons, ExitCode::HealthAlert, format!("{edge_hits} browser edge hits in window but 0 page beacons. Check the script tag."))
        };
        return (build(state, None, None, views, edge_hits, canary_ok, limits, meaning), code, warnings);
    };

    let hours = hours_opt.unwrap_or(0);
    if hours > stale_after_hours {
        let (state, code, meaning) = if edge_hits == 0 {
            (HealthState::QuietSite, ExitCode::Ok, format!("Last beacon {hours}h ago and 0 browser edge hits; site is quiet."))
        } else {
            (HealthState::StaleBeacon, ExitCode::HealthAlert, format!("Last beacon {hours}h ago despite {edge_hits} browser edge hits. Beacon may be broken."))
        };
        return (build(state, Some(last), Some(hours), views, edge_hits, canary_ok, limits, meaning), code, warnings);
    }

    let (state, meaning) = if views.truncated {
        (HealthState::TruncatedData, format!("Beacon active ({hours}h ago), but views hit the 5,000-row cap."))
    } else {
        (HealthState::Healthy, format!("Beacon is healthy. Most recent view arrived {hours}h ago."))
    };
    (build(state, Some(last), Some(hours), views, edge_hits, canary_ok, limits, meaning), ExitCode::Ok, warnings)
}
