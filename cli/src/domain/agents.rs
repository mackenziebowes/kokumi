use std::collections::BTreeMap;

use serde::Serialize;

use crate::domain::api::CountsResponse;
use crate::domain::citations::{CitedSource, collect_citations};
use crate::domain::contract::{ConfidenceBand, TextValue};

const RETRIEVAL_PRODUCTS: &[&str] = &[
    "OAI-SearchBot",
    "ChatGPT-User",
    "Perplexity-User",
    "Claude-User",
    "Claude-SearchBot",
    "Google-user-triggered",
];

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct AgentBreakdown {
    pub operator: TextValue,
    pub product: TextValue,
    pub band: ConfidenceBand,
    pub pages: u64,
    pub twins: u64,
    pub llms_txt: u64,
    pub total: u64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct AgentsReport {
    pub agents: Vec<AgentBreakdown>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub cited: Vec<CitedSource>,
    pub meaning: String,
}

/// Build verified vs claimed agent breakdown and optional confirmed/likely citations.
pub fn build_agents_report(counts: &CountsResponse, include_cited: bool) -> AgentsReport {
    let mut map: BTreeMap<(&str, &str, bool), (u64, u64, u64)> = BTreeMap::new();
    let mut retrieval_by_path: BTreeMap<&str, u64> = BTreeMap::new();

    for r in &counts.edge {
        let verified = match r.audience.as_str() {
            "verified-agent" => true,
            "claimed-agent" => false,
            _ => continue,
        };
        let op = r.operator.as_deref().filter(|s| !s.is_empty()).unwrap_or("Unknown");
        let prod = r.product.as_deref().filter(|s| !s.is_empty()).unwrap_or("Unknown");
        let entry = map.entry((op, prod, verified)).or_default();
        match r.kind.as_str() {
            "twin" => entry.1 += r.n,
            "llms.txt" => entry.2 += r.n,
            _ => entry.0 += r.n,
        }
        if verified && RETRIEVAL_PRODUCTS.contains(&prod) {
            *retrieval_by_path.entry(&r.path).or_insert(0) += r.n;
        }
    }

    let mut agents: Vec<AgentBreakdown> = map.into_iter().map(|((op, prod, ver), (pages, twins, llms_txt))| {
        AgentBreakdown {
            operator: TextValue::known(op),
            product: TextValue::known(prod),
            band: if ver { ConfidenceBand::VerifiedAgent } else { ConfidenceBand::ClaimedAgent },
            pages, twins, llms_txt, total: pages + twins + llms_txt,
        }
    }).collect();
    agents.sort_by(|a, b| b.total.cmp(&a.total));

    let cited = if include_cited { collect_citations(counts, &retrieval_by_path) } else { vec![] };
    let v_total: u64 = agents.iter().filter(|a| a.band == ConfidenceBand::VerifiedAgent).map(|a| a.total).sum();
    let c_total: u64 = agents.iter().filter(|a| a.band == ConfidenceBand::ClaimedAgent).map(|a| a.total).sum();
    let meaning = format!("{v_total} verified agent requests and {c_total} claimed agent requests in window.");
    AgentsReport { agents, cited, meaning }
}
