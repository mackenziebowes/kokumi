//! POST /api/v1/markers. The server stamps `at` unless the caller sends a recent one.
use worker::wasm_bindgen::JsValue;
use worker::*;

use crate::s;

pub(super) async fn insert(db: &D1Database, body: &serde_json::Value, now_ms: i64) -> Result<std::result::Result<serde_json::Value, &'static str>> {
    let note = body["note"].as_str().map(str::trim).unwrap_or("");
    if note.is_empty() || note.chars().count() > 160 || note.chars().any(|c| c.is_control()) {
        return Ok(Err("note must be 1..=160 characters without control characters"));
    }
    let path = body["path"].as_str().map(str::trim).unwrap_or("");
    if !path.is_empty() && (!path.starts_with('/') || path.starts_with("//") || path.contains('?') || path.contains('#') || path.chars().count() > 200) {
        return Ok(Err("path must be empty or an absolute path without ? or #"));
    }
    let at = body["at"].as_i64().unwrap_or(0);
    let at = if (now_ms - 7 * 86_400_000..=now_ms + 60_000).contains(&at) { at } else { now_ms };
    let id = body["id"].as_str().map(str::trim).filter(|s| !s.is_empty()).map(|s| s.to_string()).unwrap_or_else(|| marker_id(note, at));
    if !id.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-') || id.len() > 40 {
        return Ok(Err("marker id must be 1..=40 chars [A-Za-z0-9_-]"));
    }
    db.prepare("INSERT INTO change_markers (id, note, path, at) VALUES (?1,?2,?3,?4)")
        .bind(&[s(&id), s(note), s(path), JsValue::from_f64(at as f64)])?
        .run()
        .await?;
    Ok(Ok(serde_json::json!({ "marker": {"id": id, "note": note, "path": path, "at": at} })))
}

fn marker_id(note: &str, at: i64) -> String {
    let mut h: u32 = 2_166_136_261;
    for b in note.bytes() { h ^= b as u32; h = h.wrapping_mul(1_677_7619); }
    format!("mk_{at:x}{:04x}", (h & 0xffff) as u16)
}
