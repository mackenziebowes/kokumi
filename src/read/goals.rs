//! /api/v1/goals: configured conversion goals.
use worker::*;

pub(super) async fn report(db: &D1Database) -> Result<Response> {
    let goals = db
        .prepare("SELECT name, kind, target, created_at FROM goals ORDER BY created_at DESC LIMIT 200")
        .all()
        .await?
        .results::<serde_json::Value>()?;
    Response::from_json(&serde_json::json!({ "goals": goals }))
}
