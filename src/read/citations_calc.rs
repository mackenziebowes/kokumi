use std::collections::{BTreeMap, BTreeSet};

pub use crate::read::citations_canon::{
    HitAggRow, VisitAggRow, ai_engine_of, canonical_page_path,
};
use crate::read::citations_rows::{PageAcc, into_row};
use crate::types::{
    AttributionLedgerMeta, BotIntent, CitationState, CitationsResponse, PageCitationRow,
    bot_intent,
};

pub fn compute_citations(
    hits: &[HitAggRow],
    visits: &[VisitAggRow],
    from: &str,
    to: &str,
    days: u32,
    ranges_vintage: &str,
    include_meta: bool,
    state_filter: Option<CitationState>,
    limit: usize,
) -> CitationsResponse {
    let mut pages: BTreeMap<String, PageAcc> = BTreeMap::new();
    let mut all_twins: BTreeSet<String> = BTreeSet::new();
    let (mut edge_proxy_active, mut claimed_quarantined) = (false, 0u64);
    let (mut total_retrieval, mut total_confirmed) = (0u64, 0u64);

    for h in hits.iter().filter(|h| h.n > 0) {
        let canon = canonical_page_path(&h.path, &h.kind);
        let acc = pages.entry(canon.clone()).or_default();
        let in_win = h.day.as_str() >= from;
        if in_win {
            acc.active = true;
            edge_proxy_active = true;
            if (h.kind == "twin" || h.path.ends_with(".md")) && h.path != canon {
                acc.twins.insert(h.path.clone());
                all_twins.insert(h.path.clone());
            }
        }
        match h.audience.as_str() {
            "verified-agent" => match bot_intent(&h.product) {
                BotIntent::Retrieval => {
                    *acc.retrieval_by_day.entry(h.day.clone()).or_insert(0) += h.n;
                    if in_win { acc.verified_retrieval += h.n; total_retrieval += h.n; }
                }
                BotIntent::Training if in_win => acc.verified_training += h.n,
                BotIntent::Unknown if in_win => acc.verified_unknown += h.n,
                _ => {}
            },
            "claimed-agent" if in_win => { acc.claimed_reads += h.n; claimed_quarantined += h.n; }
            _ => {}
        }
    }

    for v in visits.iter().filter(|v| v.n > 0 && v.day.as_str() >= from) {
        let acc = pages.entry(canonical_page_path(&v.path, "page")).or_default();
        acc.active = true;
        if let Some(engine) = ai_engine_of(&v.referrer_host, &v.ref_tag) {
            acc.cited_confirmed += v.n;
            total_confirmed += v.n;
            *acc.engines.entry(engine).or_insert(0) += v.n;
        } else if v.referrer_host.trim().is_empty() {
            *acc.direct_by_day.entry(v.day.clone()).or_insert(0) += v.n;
        }
    }

    let mut rows: Vec<PageCitationRow> = pages
        .into_iter()
        .filter(|(_, acc)| acc.active)
        .map(|(path, acc)| into_row(path, acc))
        .collect();

    if let Some(target) = state_filter { rows.retain(|r| r.state == target); }
    rows.sort_by(|a, b| {
        (b.verified_retrieval + b.cited_confirmed)
            .cmp(&(a.verified_retrieval + a.cited_confirmed))
            .then_with(|| b.cited_confirmed.cmp(&a.cited_confirmed))
            .then_with(|| b.verified_training.cmp(&a.verified_training))
            .then_with(|| b.claimed_reads.cmp(&a.claimed_reads))
            .then_with(|| a.canonical_path.cmp(&b.canonical_path))
    });
    let truncated = rows.len() > limit;
    rows.truncate(limit);

    let note = (total_retrieval == 0 && total_confirmed > 0).then(|| "CORS-only mode: edge AI reads require Cloudflare proxy".to_string());
    let meta = include_meta.then(|| AttributionLedgerMeta {
        ranges_vintage: ranges_vintage.into(),
        edge_proxy_active,
        twin_paths_folded: all_twins.len() as u64,
        causal_lag_days: 1,
        claimed_quarantined,
    });

    CitationsResponse { from: from.into(), to: to.into(), days, truncated, note, meta, rows }
}

#[cfg(test)]
#[path = "citations_calc_test.rs"]
mod tests;
