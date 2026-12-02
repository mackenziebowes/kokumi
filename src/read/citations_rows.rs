use std::collections::{BTreeMap, BTreeSet};

use crate::read::citations_canon::prev_day;
use crate::types::{CitationState, EngineCount, PageCitationRow, RatioStatus};

#[derive(Default)]
pub(crate) struct PageAcc {
    pub twins: BTreeSet<String>,
    pub verified_retrieval: u64,
    pub verified_training: u64,
    pub verified_unknown: u64,
    pub claimed_reads: u64,
    pub cited_confirmed: u64,
    pub engines: BTreeMap<&'static str, u64>,
    pub retrieval_by_day: BTreeMap<String, u64>,
    pub direct_by_day: BTreeMap<String, u64>,
    pub active: bool,
}

fn state_of(acc: &PageAcc) -> CitationState {
    if acc.verified_retrieval == 0 && acc.cited_confirmed > 0 {
        CitationState::ConfirmedNoEdgeRead
    } else if acc.verified_retrieval > 0 && acc.cited_confirmed > 0 {
        CitationState::CitedConverting
    } else if acc.verified_retrieval > 0 {
        CitationState::ZeroClickAbsorption
    } else if acc.verified_training > 0 {
        CitationState::TrainingOnly
    } else if acc.claimed_reads > 0 {
        CitationState::ClaimedOnly
    } else {
        CitationState::Quiet
    }
}

fn ratio_of(verified_retrieval: u64, cited_confirmed: u64) -> RatioStatus {
    if verified_retrieval < 5 {
        RatioStatus::BelowFloor { min_retrieval: 5 }
    } else {
        let pct = (cited_confirmed.saturating_mul(100) / verified_retrieval).min(u32::MAX as u64) as u32;
        RatioStatus::Computed { confirmed_per_100_retrieval: pct }
    }
}

fn match_likely(mut rem: BTreeMap<String, u64>, direct: &BTreeMap<String, u64>) -> u64 {
    let mut total = 0u64;
    for (day, &visits) in direct {
        let mut need = visits;
        if let Some(pd) = prev_day(day)
            && let Some(slot) = rem.get_mut(&pd)
        {
            let take = (*slot).min(need);
            *slot -= take;
            need -= take;
            total += take;
        }
        if need > 0
            && let Some(slot) = rem.get_mut(day)
        {
            let take = (*slot).min(need);
            *slot -= take;
            total += take;
        }
    }
    total
}

pub(crate) fn into_row(canonical_path: String, acc: PageAcc) -> PageCitationRow {
    let state = state_of(&acc);
    let ratio = ratio_of(acc.verified_retrieval, acc.cited_confirmed);
    let cited_likely_max = match_likely(acc.retrieval_by_day, &acc.direct_by_day);
    let mut engines: Vec<EngineCount> = acc
        .engines
        .into_iter()
        .map(|(e, visits)| EngineCount { engine: e.into(), visits })
        .collect();
    engines.sort_by(|a, b| b.visits.cmp(&a.visits).then_with(|| a.engine.cmp(&b.engine)));
    PageCitationRow {
        canonical_path,
        folded_twins: acc.twins.into_iter().collect(),
        verified_retrieval: acc.verified_retrieval,
        verified_training: acc.verified_training,
        verified_unknown: acc.verified_unknown,
        claimed_reads: acc.claimed_reads,
        cited_confirmed: acc.cited_confirmed,
        cited_likely_max,
        engines,
        ratio,
        state,
    }
}
