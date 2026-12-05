//! Bounded D1 reads for ladders and reading. Visitor keys stay inside this module.
use worker::*;

use crate::loopm::{Hit, Sample, vancouver_hour};
use crate::s;

pub(super) struct Window {
    pub from_ms: i64,
    pub to_ms: i64,
    pub path: String,
}

pub(super) async fn load_hits(db: &D1Database, w: &Window) -> Result<(Vec<Hit>, bool)> {
    let from_day = crate::loopm::vancouver_day(w.from_ms);
    let to_day = crate::loopm::vancouver_day(w.to_ms.saturating_sub(1).max(w.from_ms));
    let views = query(db, "SELECT visitor, at, day, path, ref, referrer_host FROM views WHERE day >= ?1 AND day <= ?2 AND visitor IS NOT NULL ORDER BY at ASC LIMIT 20000", &from_day, &to_day).await?;
    let comps = query(db, "SELECT v.visitor AS visitor, v.at AS at, v.day AS day, c.path AS path, v.ref AS ref, v.referrer_host AS referrer_host, c.component AS component FROM component_events c JOIN views v ON v.view = c.view WHERE c.day >= ?1 AND c.day <= ?2 AND v.visitor IS NOT NULL LIMIT 20000", &from_day, &to_day).await?;
    let tools = query(db, "SELECT visitor, at, day, tool FROM tool_events WHERE day >= ?1 AND day <= ?2 AND visitor IS NOT NULL AND outcome = 'ok' LIMIT 5000", &from_day, &to_day).await?;
    let truncated = views.len() == 20_000 || comps.len() == 20_000 || tools.len() == 5_000;
    let mut hits = Vec::new();
    for row in views { push_view(&mut hits, &row, w); }
    for row in comps { push_component(&mut hits, &row, w); }
    if w.path.is_empty() {
        for row in tools { push_tool(&mut hits, &row, w); }
    }
    Ok((hits, truncated))
}

pub(super) async fn load_samples(db: &D1Database, w: &Window) -> Result<(Vec<Sample>, bool)> {
    let from_day = crate::loopm::vancouver_day(w.from_ms);
    let to_day = crate::loopm::vancouver_day(w.to_ms.saturating_sub(1).max(w.from_ms));
    let rows = query(db, "SELECT path, at, visible_ms, deepest_scroll FROM views WHERE day >= ?1 AND day <= ?2 ORDER BY at ASC LIMIT 50000", &from_day, &to_day).await?;
    let truncated = rows.len() == 50_000;
    let samples = rows.into_iter().filter_map(|row| {
        let at = num(&row, "at");
        let path = txt(&row, "path");
        if at < w.from_ms || at >= w.to_ms || !path_ok(&path, &w.path) { return None; }
        Some(Sample { path, visible_ms: num(&row, "visible_ms").max(0) as u64, scroll: num(&row, "deepest_scroll").clamp(0, 100) as u8 })
    }).collect();
    Ok((samples, truncated))
}

async fn query(db: &D1Database, sql: &str, from_day: &str, to_day: &str) -> Result<Vec<serde_json::Value>> {
    Ok(db.prepare(sql).bind(&[s(from_day), s(to_day)])?.all().await?.results::<serde_json::Value>()?)
}

fn push_view(out: &mut Vec<Hit>, row: &serde_json::Value, w: &Window) {
    let path = txt(row, "path");
    let at = num(row, "at");
    if at < w.from_ms || at >= w.to_ms || !path_ok(&path, &w.path) { return; }
    out.push(hit_of(row, at, path, String::new(), String::new()));
}

fn push_component(out: &mut Vec<Hit>, row: &serde_json::Value, w: &Window) {
    let path = txt(row, "path");
    let at = num(row, "at");
    let component = txt(row, "component");
    if component.is_empty() || at < w.from_ms || at >= w.to_ms || !path_ok(&path, &w.path) { return; }
    out.push(hit_of(row, at, path, component, String::new()));
}

fn push_tool(out: &mut Vec<Hit>, row: &serde_json::Value, w: &Window) {
    let at = num(row, "at");
    let tool = txt(row, "tool");
    if tool.is_empty() || at < w.from_ms || at >= w.to_ms { return; }
    out.push(hit_of(row, at, String::new(), String::new(), tool));
}

fn hit_of(row: &serde_json::Value, at: i64, path: String, component: String, tool: String) -> Hit {
    Hit {
        visitor: txt(row, "visitor"), at, day: txt(row, "day"), path,
        ref_tag: txt(row, "ref"), host: txt(row, "referrer_host"), component, tool,
        hour: vancouver_hour(at),
    }
}

fn path_ok(path: &str, filter: &str) -> bool {
    filter.is_empty() || path == filter || path.starts_with(&format!("{filter}/"))
}

fn num(v: &serde_json::Value, k: &str) -> i64 {
    v.get(k).and_then(|x| x.as_i64().or_else(|| x.as_f64().map(|n| n as i64))).unwrap_or(0)
}

fn txt(v: &serde_json::Value, k: &str) -> String {
    v.get(k).and_then(|x| x.as_str()).unwrap_or("").to_string()
}
