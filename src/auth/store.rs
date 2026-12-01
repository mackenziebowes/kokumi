use serde::Deserialize;
use worker::wasm_bindgen::JsValue;
use worker::*;

use crate::auth::policy::{AuthState, StoredToken, TokenScope, hash_token};
use crate::s;

#[derive(Deserialize)]
struct TokenRow {
    token_id: String,
    scope: String,
    expires_at: Option<i64>,
    revoked_at: Option<i64>,
    last_country: Option<String>,
    last_colo: Option<String>,
}

pub(super) async fn has_active_tokens(db: &D1Database) -> std::result::Result<bool, ()> {
    #[derive(Deserialize)]
    struct CountRow { n: i64 }
    let Ok(q) = db.prepare("SELECT COUNT(*) AS n FROM api_tokens WHERE revoked_at IS NULL").first::<CountRow>(None).await else {
        return Err(());
    };
    Ok(q.is_some_and(|r| r.n > 0))
}

pub(super) async fn lookup_token(db: &D1Database, raw: &str) -> std::result::Result<Option<StoredToken>, ()> {
    let hash = hash_token(raw);
    let Ok(row) = db
        .prepare("SELECT token_id, scope, expires_at, revoked_at, last_country, last_colo FROM api_tokens WHERE token_hash = ?1 LIMIT 1")
        .bind(&[s(&hash)])
        .map_err(|_| ())?
        .first::<TokenRow>(None)
        .await
    else {
        return Err(());
    };
    Ok(row.and_then(|r| {
        Some(StoredToken {
            token_id: r.token_id,
            scope: TokenScope::parse(&r.scope)?,
            expires_at: r.expires_at,
            revoked_at: r.revoked_at,
            last_country: r.last_country,
            last_colo: r.last_colo,
        })
    }))
}

pub(super) async fn record_audit(
    db: &D1Database,
    now_ms: i64,
    token_id: &str,
    route: &str,
    required: TokenScope,
    state: &AuthState,
    country: &str,
    colo: &str,
) {
    let new_origin = matches!(state, AuthState::Allowed { new_origin: true, .. });
    if let Ok(q) = db
        .prepare("INSERT INTO api_audit_log (at, token_id, route, scope_required, outcome, status, country, colo, new_origin) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)")
        .bind(&[
            JsValue::from_f64(now_ms as f64),
            s(token_id),
            s(route),
            s(required.name()),
            s(state.outcome()),
            JsValue::from_f64(state.status() as f64),
            s(country),
            s(colo),
            JsValue::from_f64(if new_origin { 1.0 } else { 0.0 }),
        ])
    {
        let _ = q.run().await;
    }
    if let AuthState::Allowed { legacy: false, .. } = state {
        if let Ok(q) = db.prepare("UPDATE api_tokens SET last_country = ?2, last_colo = ?3 WHERE token_id = ?1").bind(&[s(token_id), s(country), s(colo)]) {
            let _ = q.run().await;
        }
    }
}
