use serde::Serialize;
use worker::wasm_bindgen::JsValue;
use worker::*;

use crate::s;

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct GoalInput {
    pub name: String,
    pub kind: &'static str,
    pub target: String,
}

pub fn parse_goal(body: &serde_json::Value) -> std::result::Result<GoalInput, &'static str> {
    let name = body["name"].as_str().map(str::trim).unwrap_or("");
    if name.is_empty() || name.chars().count() > 80 {
        return Err("goal name must be 1..=80 characters");
    }
    let kind = match body["kind"].as_str().map(str::trim) {
        Some("page_reached") => "page_reached",
        Some("component_submitted") => "component_submitted",
        Some("tool_used") => "tool_used",
        _ => return Err("goal kind must be page_reached, component_submitted, or tool_used"),
    };
    let target = body["target"].as_str().map(str::trim).unwrap_or("");
    if target.is_empty() || target.chars().count() > 200 {
        return Err("goal target must be 1..=200 characters");
    }
    if kind == "page_reached" {
        if !target.starts_with('/') || target.starts_with("//") {
            return Err("page_reached goal target must start with `/` (never `//`)");
        }
        if target.contains('?') || target.contains('#') {
            return Err("page_reached targets cannot contain `?` or `#` because /api/hit strips query strings; use a dedicated path like /contact/thanks, component_submitted, or x-kokumi-goal");
        }
    }
    Ok(GoalInput { name: name.to_string(), kind, target: target.to_string() })
}

pub(super) async fn upsert(
    db: &D1Database,
    body: &serde_json::Value,
    now_ms: i64,
) -> Result<std::result::Result<serde_json::Value, &'static str>> {
    let goal = match parse_goal(body) {
        Ok(g) => g,
        Err(msg) => return Ok(Err(msg)),
    };
    db.prepare(
        "INSERT INTO goals (name, kind, target, created_at) VALUES (?1,?2,?3,?4) \
         ON CONFLICT(name) DO UPDATE SET kind = excluded.kind, target = excluded.target, created_at = excluded.created_at",
    )
    .bind(&[s(&goal.name), s(goal.kind), s(&goal.target), JsValue::from_f64(now_ms as f64)])?
    .run()
    .await?;
    Ok(Ok(serde_json::json!({ "goal": goal, "created_at": now_ms })))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_goal_inputs_and_schema_defines_tables() {
        let valid = serde_json::json!({ "name": "signup", "kind": "page_reached", "target": "/thanks" });
        assert_eq!(
            parse_goal(&valid),
            Ok(GoalInput { name: "signup".into(), kind: "page_reached", target: "/thanks".into() })
        );
        assert!(parse_goal(&serde_json::json!({ "name": "", "kind": "page_reached", "target": "/x" })).is_err());
        assert!(parse_goal(&serde_json::json!({ "name": "g", "kind": "bad", "target": "/x" })).is_err());
        assert!(parse_goal(&serde_json::json!({ "name": "g", "kind": "tool_used", "target": "" })).is_err());
        assert!(parse_goal(&serde_json::json!({ "name": "g", "kind": "page_reached", "target": "/contact?sent=1" })).is_err());
        assert!(parse_goal(&serde_json::json!({ "name": "g", "kind": "page_reached", "target": "/contact#thanks" })).is_err());
        assert!(parse_goal(&serde_json::json!({ "name": "g", "kind": "page_reached", "target": "//evil.com" })).is_err());

        let schema = include_str!("../../schema.sql");
        let mig = include_str!("../../migrations/2026-12-02-goals-idempotency.sql");
        for sql in [schema, mig] {
            assert!(sql.contains("CREATE TABLE IF NOT EXISTS goals"));
            assert!(sql.contains("CREATE TABLE IF NOT EXISTS idempotency_keys"));
        }
    }
}
