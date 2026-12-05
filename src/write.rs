//! Write API routes. Goals, links, and markers accept `config`. Import and archive stay `write`.
mod campaigns;
mod goals;
mod import;
mod ladders;
mod markers;

use serde::Deserialize;
use worker::wasm_bindgen::JsValue;
use worker::*;

use crate::auth::{Need, TokenScope, authenticate};
use crate::{db_of, s};

#[derive(Deserialize)]
struct IdemRow {
    route: String,
    response_json: String,
}

fn idempotency_key_of(req: &Request) -> Option<String> {
    let raw = req.headers().get("idempotency-key").ok().flatten()?;
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed.len() > 128 {
        None
    } else {
        Some(trimmed.to_string())
    }
}

fn json_status(val: &serde_json::Value, status: u16, replay: bool) -> Result<Response> {
    let mut resp = Response::from_json(val)?.with_status(status);
    if replay {
        resp.headers_mut().set("x-idempotent-replay", "true")?;
    }
    Ok(resp)
}

pub(crate) async fn write_api(mut req: Request, url: &Url, env: &Env, ctx: &Context) -> Result<Response> {
    let route = url.path().to_string();
    let need = if route == "/api/v1/import" { Need::Write } else { Need::ConfigWrite };
    let auth = match authenticate(&req, env, ctx, &route, need).await? {
        Ok(state) => state,
        Err(resp) => return Ok(resp),
    };
    let scope = match auth {
        crate::auth::AuthState::Allowed { scope, .. } => scope,
        _ => return json_status(&serde_json::json!({"error": "auth_bug", "message": "unexpected auth state"}), 500, false),
    };
    let db = db_of(env)?;
    let now_ms = Date::now().as_millis() as i64;
    let idem_key = idempotency_key_of(&req);

    if let Some(key) = idem_key.as_deref()
        && let Ok(Some(hit)) = db
            .prepare("SELECT route, response_json FROM idempotency_keys WHERE key = ?1 LIMIT 1")
            .bind(&[s(key)])?
            .first::<IdemRow>(None)
            .await
    {
        if hit.route != route {
            return json_status(
                &serde_json::json!({ "error": "idempotency_conflict", "message": "idempotency key used for another route" }),
                409,
                false,
            );
        }
        let parsed: serde_json::Value = serde_json::from_str(&hit.response_json).unwrap_or(serde_json::Value::Null);
        return json_status(&parsed, 200, true);
    }

    let body: serde_json::Value = match req.json().await {
        Ok(v) => v,
        Err(_) => return json_status(&serde_json::json!({ "error": "invalid_json", "message": "request body must be valid JSON" }), 400, false),
    };

    if route == "/api/v1/campaigns" {
        let archived = body["status"].as_str().map(|s| s.trim() == "archived").unwrap_or(false);
        let no_target = body["target_path"].as_str().map(str::trim).filter(|s| !s.is_empty()).is_none();
        if archived && no_target && !scope.allows(TokenScope::Write) {
            return json_status(&serde_json::json!({ "error": "insufficient_scope", "message": "archiving a link requires `write` scope" }), 403, false);
        }
    }

    let outcome = match route.as_str() {
        "/api/v1/goals" => goals::upsert(&db, &body, now_ms).await?,
        "/api/v1/ladders" => ladders::upsert(&db, &body, now_ms).await?,
        "/api/v1/markers" => markers::insert(&db, &body, now_ms).await?,
        "/api/v1/import" => import::ingest(&db, &body).await?,
        "/api/v1/campaigns" => campaigns::upsert(&db, env, &body, now_ms).await?,
        _ => return json_status(&serde_json::json!({ "error": "not_found", "message": "unknown write route" }), 404, false),
    };

    match outcome {
        Ok(payload) => {
            if let Some(key) = idem_key.as_deref()
                && let Ok(serialized) = serde_json::to_string(&payload)
                && let Ok(q) = db
                    .prepare("INSERT OR IGNORE INTO idempotency_keys (key, route, created_at, response_json) VALUES (?1,?2,?3,?4)")
                    .bind(&[s(key), s(&route), JsValue::from_f64(now_ms as f64), s(&serialized)])
            {
                let _ = q.run().await;
            }
            json_status(&payload, 200, false)
        }
        Err(msg) => json_status(&serde_json::json!({ "error": "bad_request", "message": msg }), 400, false),
    }
}
