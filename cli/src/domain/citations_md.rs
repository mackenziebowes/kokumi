use crate::domain::api_citations::{CitationsResponse, RatioStatus};
use crate::domain::contract::TextValue;
use crate::domain::sanitize::sanitize_untrusted;

fn clean(text: &str) -> String {
    text.replace('\u{2014}', ", ").replace('\u{2013}', "-")
}

fn cell_untrusted(raw: &str) -> String {
    let val = match sanitize_untrusted(raw) {
        TextValue::Known { known } => known,
        TextValue::Untrusted { untrusted, .. } => untrusted,
    };
    clean(&val).replace('|', "\\|")
}

fn ratio_text(r: RatioStatus) -> String {
    match r {
        RatioStatus::BelowFloor { min_retrieval } => format!("<{min_retrieval} reads"),
        RatioStatus::Computed { confirmed_per_100_retrieval } => format!("{confirmed_per_100_retrieval}/100"),
    }
}

pub fn render_citations_md(res: &CitationsResponse) -> String {
    let mut lines = vec![
        format!("# AI Read vs. Cited ({} to {})", res.from, res.to),
        String::new(),
        "Source: live from /api/v1/citations.".to_string(),
    ];
    if let Some(note) = &res.note {
        lines.push(format!("Note: {}", clean(note)));
    }
    if let Some(m) = &res.meta {
        lines.push(format!(
            "Meta: ranges_vintage={}, edge_proxy_active={}, twin_paths_folded={}, causal_lag_days={}, claimed_quarantined={}.",
            m.ranges_vintage, m.edge_proxy_active, m.twin_paths_folded, m.causal_lag_days, m.claimed_quarantined
        ));
    }
    lines.push(String::new());
    if res.rows.is_empty() {
        lines.push("No citation rows in this window.".into());
    } else {
        lines.push("| Page | Retrieval | Training | Confirmed | Likely max | Ratio | State | Claimed (quarantined) |".into());
        lines.push("| --- | ---: | ---: | ---: | ---: | --- | --- | ---: |".into());
        for r in &res.rows {
            lines.push(format!(
                "| {} | {} | {} | {} | {} | {} | {} | {} |",
                cell_untrusted(&r.canonical_path),
                r.verified_retrieval,
                r.verified_training,
                r.cited_confirmed,
                r.cited_likely_max,
                ratio_text(r.ratio),
                r.state.as_str(),
                r.claimed_reads
            ));
        }
    }
    clean(&lines.join("\n")) + "\n"
}
