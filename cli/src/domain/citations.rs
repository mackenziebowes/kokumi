use std::collections::{BTreeMap, BTreeSet};

use serde::Serialize;

use crate::domain::api::CountsResponse;
use crate::domain::contract::{ConfidenceBand, TextValue};
use crate::domain::sanitize::{classify_referrer, sanitize_untrusted};

const AI_ENGINES: &[(&str, &str)] = &[
    ("chatgpt.com", "chatgpt.com"),
    ("chatgpt-com", "chatgpt.com"),
    ("perplexity.ai", "perplexity.ai"),
    ("perplexity-ai", "perplexity.ai"),
    ("claude.ai", "claude.ai"),
    ("claude-ai", "claude.ai"),
    ("copilot.microsoft.com", "copilot.microsoft.com"),
    ("gemini.google.com", "gemini.google.com"),
    ("you.com", "you.com"),
    ("phind.com", "phind.com"),
];

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct CitedSource {
    pub source: TextValue,
    pub band: ConfidenceBand,
    pub visits: u64,
    pub top_pages: Vec<TextValue>,
    pub meaning: String,
}

fn ai_engine_of(host: Option<&str>, tag: Option<&str>) -> Option<&'static str> {
    for raw in [host.unwrap_or(""), tag.unwrap_or("")] {
        let low = raw.trim().to_ascii_lowercase();
        let norm = low.strip_prefix("www.").unwrap_or(&low);
        if let Some((_, canonical)) = AI_ENGINES.iter().find(|(needle, _)| norm == *needle) {
            return Some(canonical);
        }
    }
    None
}

/// Collect `cited-confirmed` (AI answer-engine referrers) and `cited-likely` (retrieval -> direct) visits.
pub fn collect_citations(counts: &CountsResponse, retrieval_by_path: &BTreeMap<&str, u64>) -> Vec<CitedSource> {
    let mut confirmed: BTreeMap<&str, (u64, BTreeMap<&str, u64>)> = BTreeMap::new();
    let mut direct_by_path: BTreeMap<&str, u64> = BTreeMap::new();

    for b in &counts.beacon {
        if let Some(engine) = ai_engine_of(b.referrer_host.as_deref(), b.ref_tag.as_deref()) {
            let entry = confirmed.entry(engine).or_default();
            entry.0 += b.n;
            *entry.1.entry(&b.path).or_insert(0) += b.n;
        } else if b.referrer_host.as_deref().unwrap_or("").is_empty() {
            *direct_by_path.entry(&b.path).or_insert(0) += b.n;
        }
    }

    let mut out: Vec<CitedSource> = confirmed.into_iter().map(|(engine, (visits, pages))| {
        let mut sorted: Vec<(&str, u64)> = pages.into_iter().collect();
        sorted.sort_by(|a, b| b.1.cmp(&a.1));
        CitedSource {
            source: classify_referrer(engine),
            band: ConfidenceBand::CitedConfirmed,
            visits,
            top_pages: sorted.into_iter().take(3).map(|(p, _)| sanitize_untrusted(p)).collect(),
            meaning: format!("{visits} confirmed human visits referred by {engine}."),
        }
    }).collect();

    let mut likely_visits = 0u64;
    let mut likely_pages = BTreeSet::new();
    for (path, reads) in retrieval_by_path {
        if let Some(direct) = direct_by_path.get(path) {
            let matched = (*reads).min(*direct);
            if matched > 0 {
                likely_visits += matched;
                likely_pages.insert(*path);
            }
        }
    }
    if likely_visits > 0 {
        out.push(CitedSource {
            source: TextValue::known("retrieval-to-direct"),
            band: ConfidenceBand::CitedLikely,
            visits: likely_visits,
            top_pages: likely_pages.into_iter().take(3).map(sanitize_untrusted).collect(),
            meaning: format!("Up to {likely_visits} direct human visits on paths fetched by verified AI retrieval bots in the same window."),
        });
    }
    out
}
