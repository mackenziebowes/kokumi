use serde::Serialize;

use crate::domain::api_citations::{
    AttributionLedgerMeta, CitationState, CitationsResponse, RatioStatus,
};
use crate::domain::budget::{TokenBudget, estimate_tokens, trim_to_budget};
use crate::domain::contract::{OmittedSummary, TextValue};
use crate::domain::sanitize::sanitize_untrusted;
use crate::domain::window::SinceWindow;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct SanitizedEngineCount {
    pub engine: TextValue,
    pub visits: u64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct SanitizedPageCitationRow {
    pub canonical_path: TextValue,
    pub folded_twins: Vec<TextValue>,
    pub verified_retrieval: u64,
    pub verified_training: u64,
    pub verified_unknown: u64,
    pub claimed_reads: u64,
    pub cited_confirmed: u64,
    pub cited_likely_max: u64,
    pub engines: Vec<SanitizedEngineCount>,
    pub ratio: RatioStatus,
    pub state: CitationState,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct SanitizedCitationsReport {
    pub from: String,
    pub to: String,
    pub days: u32,
    pub truncated: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub note: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub meta: Option<AttributionLedgerMeta>,
    pub rows: Vec<SanitizedPageCitationRow>,
}

pub fn sanitize_report(
    res: CitationsResponse,
    since: &SinceWindow,
    budget: Option<TokenBudget>,
) -> (SanitizedCitationsReport, Option<OmittedSummary>) {
    let rows: Vec<SanitizedPageCitationRow> = res
        .rows
        .into_iter()
        .map(|r| SanitizedPageCitationRow {
            canonical_path: sanitize_untrusted(&r.canonical_path),
            folded_twins: r.folded_twins.into_iter().map(|t| sanitize_untrusted(&t)).collect(),
            verified_retrieval: r.verified_retrieval,
            verified_training: r.verified_training,
            verified_unknown: r.verified_unknown,
            claimed_reads: r.claimed_reads,
            cited_confirmed: r.cited_confirmed,
            cited_likely_max: r.cited_likely_max,
            engines: r
                .engines
                .into_iter()
                .map(|e| SanitizedEngineCount { engine: sanitize_untrusted(&e.engine), visits: e.visits })
                .collect(),
            ratio: r.ratio,
            state: r.state,
        })
        .collect();

    let (kept, omitted) = if let Some(b) = budget {
        let overhead = estimate_tokens(&serde_json::json!({
            "from": res.from, "to": res.to, "days": res.days, "note": res.note, "meta": res.meta,
        })) + 48;
        let (k, count) = trim_to_budget(overhead, rows, b);
        let summary = (count > 0).then(|| OmittedSummary {
            count,
            why: format!("trimmed {count} rows to fit --budget {}", b.max_tokens),
            get: format!("kokumi citations --since {} --state zero-click-absorption", since.label()),
        });
        (k, summary)
    } else {
        (rows, None)
    };

    let report = SanitizedCitationsReport {
        from: res.from,
        to: res.to,
        days: res.days,
        truncated: res.truncated || omitted.is_some(),
        note: res.note,
        meta: res.meta,
        rows: kept,
    };
    (report, omitted)
}
