use serde::{Deserialize, Serialize};

use crate::domain::contract::ExitCode;
use crate::domain::health::HealthState;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LimitLevel {
    Ok,
    NearLimit,
    LimitReached,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct QuotaGauge {
    pub resource: String,
    pub used: u64,
    pub limit: u64,
    pub pct: u8,
    pub level: LimitLevel,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct LimitSnapshot {
    pub level: LimitLevel,
    #[serde(default)]
    pub dropped_writes: u64,
    pub last_drop_reason: Option<String>,
    #[serde(default)]
    pub gauges: Vec<QuotaGauge>,
}

fn hottest(gauges: &[QuotaGauge]) -> String {
    gauges
        .iter()
        .max_by_key(|g| g.pct)
        .map(|g| format!("{} at {}% ({}/{})", g.resource, g.pct, g.used, g.limit))
        .unwrap_or_else(|| "quota threshold".into())
}

/// Evaluate Worker cost-guard telemetry with ExitCode::Limit (5) precedence over stale-beacon alerts.
pub fn evaluate_limits(snap: &LimitSnapshot) -> Option<(HealthState, ExitCode, String)> {
    let hot = hottest(&snap.gauges);
    match snap.level {
        LimitLevel::LimitReached => {
            let reason = snap.last_drop_reason.as_deref().unwrap_or("free-plan quota reached");
            let msg = format!("Free-plan limit reached ({hot}; reason: {reason}). Kokumi will never upgrade your Cloudflare plan automatically.");
            Some((HealthState::LimitExhausted, ExitCode::Limit, msg))
        }
        LimitLevel::NearLimit => {
            let msg = format!("Approaching Cloudflare free-plan limit ({hot}). Kokumi will never upgrade your Cloudflare plan automatically.");
            Some((HealthState::NearLimit, ExitCode::Limit, msg))
        }
        LimitLevel::Ok if snap.dropped_writes > 0 => {
            let reason = snap.last_drop_reason.as_deref().unwrap_or("transient");
            let msg = format!("Worker dropped {} D1 write(s) (reason: {reason}).", snap.dropped_writes);
            Some((HealthState::WriteDropDetected, ExitCode::HealthAlert, msg))
        }
        LimitLevel::Ok => None,
    }
}
