//! POST /api/v1/ladders. A ladder is an ordered list of OR-matchers.
use worker::wasm_bindgen::JsValue;
use worker::*;

use crate::loopm::{parse_ladder, steps_value};
use crate::s;

pub(super) async fn upsert(db: &D1Database, body: &serde_json::Value, now_ms: i64) -> Result<std::result::Result<serde_json::Value, &'static str>> {
    let (name, steps) = match parse_ladder(body) {
        Ok(v) => v,
        Err(msg) => return Ok(Err(msg)),
    };
    let stored = steps_value(&steps);
    let raw = serde_json::to_string(&stored).unwrap_or_else(|_| "[]".into());
    db.prepare("INSERT INTO goal_ladders (name, steps_json, created_at) VALUES (?1,?2,?3) ON CONFLICT(name) DO UPDATE SET steps_json = excluded.steps_json, created_at = excluded.created_at")
        .bind(&[s(&name), s(&raw), JsValue::from_f64(now_ms as f64)])?
        .run()
        .await?;
    Ok(Ok(serde_json::json!({ "ladder": name, "steps": stored, "created_at": now_ms })))
}
