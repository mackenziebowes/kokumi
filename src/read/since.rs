//! GET /api/v1/since: leading signals and ladder steps after a marker vs the same span before it.
use worker::*;

use crate::loopm::{Grain, count_band, depth_point, fold, parse_ladder, ratio_shift};
use crate::s;

use super::loop_rows::{Window, load_hits, load_samples};

const MAX_SPAN_MS: i64 = 14 * 86_400_000;

pub(super) async fn report(db: &D1Database, q: &impl Fn(&str) -> Option<String>) -> Result<Response> {
    let id = q("marker").unwrap_or_default();
    if id.is_empty() { return Response::error("marker is required", 400); }
    #[derive(serde::Deserialize)]
    struct MarkerRow { id: String, note: String, path: String, at: i64 }
    let marker = db.prepare("SELECT id, note, path, at FROM change_markers WHERE id = ?1 LIMIT 1").bind(&[s(&id)])?.first::<MarkerRow>(None).await?;
    let Some(marker) = marker else { return Response::error("marker not found", 404); };
    let at = marker.at;
    let now = worker::Date::now().as_millis() as i64;
    if at <= 0 || at > now + 60_000 { return Response::error("marker time is outside the comparable range", 400); }
    let span = (now - at).clamp(60_000, MAX_SPAN_MS);
    let path = marker.path.clone();
    let before = Window { from_ms: at - span, to_ms: at, path: path.clone() };
    let after = Window { from_ms: at, to_ms: now + 1, path: path.clone() };
    let (b_samples, b_trunc) = load_samples(db, &before).await?;
    let (a_samples, a_trunc) = load_samples(db, &after).await?;
    let b_views = b_samples.len() as u64;
    let a_views = a_samples.len() as u64;
    let b_eng = engaged(&b_samples);
    let a_eng = engaged(&a_samples);
    let ladder = q("ladder").unwrap_or_default();
    let goals = if ladder.is_empty() { serde_json::json!([]) } else { ladder_goals(db, &ladder, &before, &after).await? };
    Response::from_json(&serde_json::json!({
        "marker": {"id": marker.id, "note": marker.note, "path": path, "at": at},
        "span_ms": span,
        "baseline": {"from": at - span, "to": at},
        "after": {"from": at, "to": now},
        "truncated": b_trunc || a_trunc,
        "note": "Baseline is the same span immediately before the marker, capped at 14 days. Rates under the sample floor are below_floor.",
        "leading": {
            "views": count_band(b_views, a_views, 20),
            "engaged_sample": ratio_shift(b_eng, b_views, a_eng, a_views, 20),
            "reading": {"before": depth_point(&b_samples), "after": depth_point(&a_samples)},
        },
        "goals": goals,
    }))
}

fn engaged(samples: &[crate::loopm::Sample]) -> u64 {
    samples.iter().filter(|s| s.visible_ms > 0 || s.scroll > 0).count() as u64
}

async fn ladder_goals(db: &D1Database, name: &str, before: &Window, after: &Window) -> Result<serde_json::Value> {
    let wide = Window { from_ms: before.from_ms, to_ms: after.to_ms, path: String::new() };
    #[derive(serde::Deserialize)]
    struct StepsRow { steps_json: String }
    let row = db.prepare("SELECT steps_json FROM goal_ladders WHERE name = ?1 LIMIT 1").bind(&[s(name)])?.first::<StepsRow>(None).await?;
    let Some(row) = row else { return Ok(serde_json::json!({"error": "ladder_not_found", "ladder": name})); };
    let parsed: serde_json::Value = serde_json::from_str(&row.steps_json).unwrap_or(serde_json::Value::Null);
    let (_n, steps) = match parse_ladder(&serde_json::json!({"name": name, "steps": parsed})) {
        Ok(v) => v,
        Err(msg) => return Ok(serde_json::json!({"error": msg})),
    };
    let (hits, trunc) = load_hits(db, &wide).await?;
    let b_hits: Vec<_> = hits.iter().filter(|h| h.at >= before.from_ms && h.at < before.to_ms).cloned().collect();
    let a_hits: Vec<_> = hits.iter().filter(|h| h.at >= after.from_ms && h.at < after.to_ms).cloned().collect();
    let b = fold(&b_hits, &steps, Grain::Day, trunc);
    let a = fold(&a_hits, &steps, Grain::Day, trunc);
    let mut rows = Vec::new();
    for (i, step) in steps.iter().enumerate() {
        let bv = b["steps"][i]["visitors"].as_u64().unwrap_or(0);
        let av = a["steps"][i]["visitors"].as_u64().unwrap_or(0);
        rows.push(serde_json::json!({"label": step.label, "before": bv, "after": av, "verdict": count_band(bv, av, 20)}));
    }
    Ok(serde_json::json!([{"ladder": name, "steps": rows}]))
}
