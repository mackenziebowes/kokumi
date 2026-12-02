//! /api/v1/citations: per-page AI retrieval/training reads joined with confirmed/likely referrals.
use worker::*;

use crate::days::day_before;
use crate::ranges::RANGES_VINTAGE;
use crate::read::citations_calc::{HitAggRow, VisitAggRow, compute_citations};
use crate::s;
use crate::types::CitationState;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) struct CitationQuery {
    pub days: u32,
    pub limit: usize,
    pub include_meta: bool,
    pub state: Option<CitationState>,
}

pub(crate) fn parse_params(q: &impl Fn(&str) -> Option<String>) -> std::result::Result<CitationQuery, &'static str> {
    let days = q("days")
        .and_then(|v| v.parse::<i64>().ok())
        .unwrap_or(14)
        .clamp(1, 90) as u32;
    let limit = q("limit")
        .and_then(|v| v.parse::<i64>().ok())
        .unwrap_or(50)
        .clamp(1, 200) as usize;
    let include_meta = matches!(q("meta").as_deref(), Some("1" | "true"));
    let state = match q("state").as_deref().map(str::trim).filter(|s| !s.is_empty()) {
        Some(raw) => Some(CitationState::parse_str(raw).ok_or("invalid state")?),
        None => None,
    };
    Ok(CitationQuery { days, limit, include_meta, state })
}

pub(super) async fn report(db: &D1Database, q: &impl Fn(&str) -> Option<String>) -> Result<Response> {
    let params = match parse_params(q) {
        Ok(p) => p,
        Err(msg) => return Response::error(msg, 400),
    };
    let days = params.days as i64;
    let from = day_before(days - 1);
    let to = day_before(0);
    let hits_from = day_before(days);

    let hits = db
        .prepare(
            "SELECT day, path, kind, audience, operator, product, SUM(n) AS n \
             FROM hits WHERE day >= ?1 AND audience IN ('verified-agent','claimed-agent') \
             GROUP BY day, path, kind, audience, operator, product",
        )
        .bind(&[s(&hits_from)])?
        .all()
        .await?
        .results::<HitAggRow>()?;

    let visits = db
        .prepare(
            "SELECT day, path, ref, referrer_host, SUM(n) AS n \
             FROM visits WHERE day >= ?1 \
             GROUP BY day, path, ref, referrer_host",
        )
        .bind(&[s(&from)])?
        .all()
        .await?
        .results::<VisitAggRow>()?;

    let body = compute_citations(
        &hits,
        &visits,
        &from,
        &to,
        params.days,
        RANGES_VINTAGE,
        params.include_meta,
        params.state,
        params.limit,
    );
    Response::from_json(&body)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn q_from<'a>(pairs: &'a [(&'a str, &'a str)]) -> impl Fn(&str) -> Option<String> + 'a {
        move |k| pairs.iter().find(|(a, _)| *a == k).map(|(_, v)| (*v).to_string())
    }

    #[test]
    fn clamps_days_limit_parses_meta_and_rejects_bad_state() {
        let p = parse_params(&q_from(&[("days", "999"), ("limit", "0"), ("meta", "1"), ("state", "zero-click-absorption")])).unwrap();
        assert_eq!(p.days, 90);
        assert_eq!(p.limit, 1);
        assert!(p.include_meta);
        assert_eq!(p.state, Some(CitationState::ZeroClickAbsorption));

        let d = parse_params(&q_from(&[])).unwrap();
        assert_eq!((d.days, d.limit, d.include_meta, d.state), (14, 50, false, None));

        assert_eq!(parse_params(&q_from(&[("state", "bogus")])), Err("invalid state"));
    }
}
