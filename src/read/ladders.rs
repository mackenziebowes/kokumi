//! GET /api/v1/ladders: ordered same-visit steps for one ladder.
use worker::*;

use crate::days::day_before;
use crate::loopm::{Grain, fold, parse_ladder};
use crate::s;

use super::loop_rows::{Window, load_hits};

pub(super) async fn report(db: &D1Database, q: &impl Fn(&str) -> Option<String>) -> Result<Response> {
    let name = q("name").unwrap_or_default();
    if name.is_empty() { return Response::error("name is required", 400); }
    let days: i64 = q("days").and_then(|v| v.parse().ok()).unwrap_or(14).clamp(1, 90);
    let grain = if q("grain").as_deref() == Some("hour") { Grain::Hour } else { Grain::Day };
    #[derive(serde::Deserialize)]
    struct StepsRow { steps_json: String }
    let row = db.prepare("SELECT steps_json FROM goal_ladders WHERE name = ?1 LIMIT 1").bind(&[s(&name)])?.first::<StepsRow>(None).await?;
    let Some(row) = row else { return Response::error("ladder not found", 404); };
    let raw = row.steps_json;
    let parsed: serde_json::Value = serde_json::from_str(&raw).unwrap_or(serde_json::Value::Null);
    let body = serde_json::json!({"name": name, "steps": parsed});
    let (_n, steps) = match parse_ladder(&body) {
        Ok(v) => v,
        Err(msg) => return Response::error(msg, 500),
    };
    let now = worker::Date::now().as_millis() as i64;
    let from_ms = now - days * 86_400_000;
    let (hits, truncated) = load_hits(db, &Window { from_ms, to_ms: now + 1, path: String::new() }).await?;
    let mut report = fold(&hits, &steps, grain, truncated);
    report["ladder"] = serde_json::json!(name);
    report["from"] = serde_json::json!(day_before(days - 1));
    Response::from_json(&report)
}
