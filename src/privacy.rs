//! Privacy posture, daily-rotating visitor keys, and generated privacy-table rows.
use serde::Serialize;
use sha2::{Digest, Sha256};
use worker::Env;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
pub struct PrivacyConfig {
    pub raw_ip_opt_in: bool,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct PrivacyRow {
    pub name: &'static str,
    pub keeps: String,
    pub omits: String,
}

pub fn config_from_env(env: &Env) -> PrivacyConfig {
    let raw_ip_opt_in = env
        .var("RAW_IP_OPT_IN")
        .map(|v| matches!(v.to_string().as_str(), "1" | "true"))
        .unwrap_or(false);
    PrivacyConfig { raw_ip_opt_in }
}

/// Hash `(salt, day, ip, ua)` into a 24-hex-char daily visitor key that cannot link across days.
pub fn daily_visitor_key(salt: &str, day: &str, ip: &str, ua: &str) -> Option<String> {
    if salt.is_empty() || ip.is_empty() {
        return None;
    }
    let digest = Sha256::digest(format!("{salt}\n{day}\n{ip}\n{ua}").as_bytes());
    Some(digest.iter().take(12).map(|b| format!("{b:02x}")).collect())
}

fn row(name: &'static str, keeps: &str, omits: &str) -> PrivacyRow {
    PrivacyRow { name, keeps: keeps.into(), omits: omits.into() }
}

pub fn privacy_rows(cfg: &PrivacyConfig) -> Vec<PrivacyRow> {
    let (v_keeps, v_omits) = if cfg.raw_ip_opt_in {
        (
            "Daily key, country, raw IP (opt-in), device class, screen/language, path, tag, referring host, time, dwell, scroll, memory view id.",
            "No cookie, no user-agent text, no region/city, no ASN/network, and no cross-day key.",
        )
    } else {
        (
            "Daily key, country, device class (phone/desktop), screen/language, path, tag, referring host, time, dwell, scroll, memory view id.",
            "No raw IP, no cookie, no user-agent text, no region/city, no ASN/network, and no cross-day key.",
        )
    };
    vec![
        row("Edge counts", "Day, path, kind (page/twin/llms.txt), tag, referring host, caller class.", "No IP, no user-agent text, no cookie, no id. IP list check runs in memory only."),
        row("Same-site clicks", "Day, destination path, source path on this site, count.", "No host, no query, no fragment, nothing about the visitor."),
        row("Beacon totals", "Day, path, tag, referring host, count when the script runs.", "No IP, no user-agent text, no cookie, no id."),
        row("Daily geo totals", "Day, country, region, city, count in an unlinked daily table.", "No path, no timestamp, no IP, no visitor key, no link to views."),
        row("Reader views", v_keeps, v_omits),
        row("Component events", "Page-load id, day, path, component, area, section, interaction, count, ms.", "No new id, no IP, no cookie."),
        row("Tool calls", "Day, time, tool, typed site name, outcome, verdict, Turnstile, caller, daily key, country.", "No IP stored; IP is used only in memory for rate limiting."),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn daily_key_rotates_by_day_and_requires_salt_and_ip() {
        assert_eq!(daily_visitor_key("", "2026-11-30", "1.2.3.4", "ua"), None);
        assert_eq!(daily_visitor_key("s", "2026-11-30", "", "ua"), None);
        let d1 = daily_visitor_key("s", "2026-11-30", "1.2.3.4", "ua").unwrap();
        assert_eq!(d1.len(), 24);
        assert_eq!(Some(d1.clone()), daily_visitor_key("s", "2026-11-30", "1.2.3.4", "ua"));
        assert_ne!(Some(d1), daily_visitor_key("s", "2026-12-01", "1.2.3.4", "ua"));
    }

    #[test]
    fn privacy_rows_reflect_raw_ip_opt_in_and_geo_schema_exists() {
        let off = privacy_rows(&PrivacyConfig { raw_ip_opt_in: false });
        let on = privacy_rows(&PrivacyConfig { raw_ip_opt_in: true });
        assert!(off.iter().find(|r| r.name == "Reader views").unwrap().omits.contains("No raw IP"));
        assert!(on.iter().find(|r| r.name == "Reader views").unwrap().keeps.contains("raw IP"));
        for sql in [include_str!("../schema.sql"), include_str!("../migrations/2026-12-01-geo-hits.sql")] {
            assert!(sql.contains("CREATE TABLE IF NOT EXISTS geo_hits"));
        }
    }
}
