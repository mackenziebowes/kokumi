//! /api/v1/health: unified health contract (`canary` classifier checks + `limits` slot for Phase 6).
use std::net::IpAddr;

use serde::Serialize;
use worker::*;

use crate::classify;
use crate::ranges::Book;
use crate::types::Audience;

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct CanaryReport {
    pub ok: bool,
    pub checked: usize,
    pub failures: Vec<String>,
}

pub fn run_canary(book: &Book) -> CanaryReport {
    let test_ip: IpAddr = "198.51.100.1".parse().unwrap();
    let gptbot_ip: IpAddr = "132.196.86.1".parse().unwrap();
    let vectors: [(&str, Option<&str>, Option<IpAddr>, Audience); 5] = [
        ("verified_gptbot", Some("GPTBot/1.0"), Some(gptbot_ip), Audience::VerifiedAgent),
        ("spoofed_gptbot", Some("GPTBot/1.0"), Some(test_ip), Audience::ClaimedAgent),
        ("claimed_claudebot", Some("ClaudeBot/1.0"), Some(test_ip), Audience::ClaimedAgent),
        (
            "browser_ua",
            Some("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36"),
            Some(test_ip),
            Audience::UnconfirmedBrowser,
        ),
        ("empty_ua", None, Some(test_ip), Audience::Unrecognised),
    ];

    let mut failures = Vec::new();
    for (name, ua, ip, expected) in vectors {
        let actual = classify::audience(&classify::caller(book, ua, ip));
        if actual != expected {
            failures.push(format!("{name}: expected {}, got {}", expected.name(), actual.name()));
        }
    }
    CanaryReport { ok: failures.is_empty(), checked: vectors.len(), failures }
}

pub(super) async fn report(db: &D1Database) -> Result<Response> {
    let canary = run_canary(crate::book());
    let limits = crate::limits::snapshot(db, &crate::today()).await;
    Response::from_json(&serde_json::json!({ "canary": canary, "limits": limits }))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn built_in_classifier_canary_passes() {
        let report = run_canary(&Book::build());
        assert!(report.ok, "canary failures: {:?}", report.failures);
        assert_eq!(report.checked, 5);
    }
}
