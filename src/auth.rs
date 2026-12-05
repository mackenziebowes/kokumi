//! Scoped token auth, rate limiting, and per-token audit logging for `/api/v1/*`.
pub mod policy;
mod store;

use worker::wasm_bindgen::JsValue;
use worker::*;

use crate::db_of;
use crate::s;

pub use policy::{AuthState, Need, TokenScope};

fn cf_text(req: &Request, key: &str) -> String {
    let cf = worker::js_sys::Reflect::get(req.inner(), &s("cf")).unwrap_or(JsValue::UNDEFINED);
    worker::js_sys::Reflect::get(&cf, &s(key))
        .ok()
        .and_then(|v| v.as_string())
        .unwrap_or_default()
}

fn json_err(status: u16, code: &str, message: &str) -> Result<Response> {
    Ok(Response::from_json(&serde_json::json!({ "error": code, "message": message }))?.with_status(status))
}

fn deny_response(state: &AuthState) -> Result<Response> {
    match state {
        AuthState::MissingBearer => json_err(401, "missing_token", "send the token as: Authorization: Bearer <token>"),
        AuthState::InvalidOrUnknown => json_err(401, "token_invalid", "the bearer token is not recognised"),
        AuthState::Expired { .. } => json_err(401, "token_expired", "the bearer token has expired"),
        AuthState::Revoked { .. } => json_err(401, "token_revoked", "the bearer token has been revoked"),
        AuthState::ForbiddenScope { required, .. } => {
            json_err(403, "insufficient_scope", &format!("requires `{required}` scope"))
        }
        AuthState::RateLimited { .. } => json_err(429, "rate_limited", "API rate limit exceeded for this token"),
        AuthState::Allowed { .. } => json_err(500, "auth_bug", "unexpected auth state"),
    }
}

pub(crate) async fn authenticate(
    req: &Request,
    env: &Env,
    ctx: &Context,
    route: &str,
    need: Need,
) -> Result<std::result::Result<AuthState, Response>> {
    let db = db_of(env)?;
    let now_ms = Date::now().as_millis() as i64;
    let country = cf_text(req, "country");
    let colo = cf_text(req, "colo");

    let header = req.headers().get("authorization")?.unwrap_or_default();
    let mut state = if let Some(raw) = header.strip_prefix("Bearer ").map(str::trim).filter(|t| !t.is_empty()) {
        match store::lookup_token(&db, raw).await {
            Ok(Some(row)) => policy::evaluate_token(&row, need, now_ms, &country, &colo),
            Ok(None) => {
                let has_tokens = store::has_active_tokens(&db).await.unwrap_or(false);
                let legacy = env.secret("READ_TOKEN").map(|s| s.to_string()).unwrap_or_default();
                if !has_tokens && !legacy.is_empty() && policy::same_const_time(raw, &legacy) && need.legacy_read_ok() {
                    AuthState::Allowed { token_id: "legacy_read_token".into(), scope: TokenScope::Read, legacy: true, new_origin: false }
                } else {
                    AuthState::InvalidOrUnknown
                }
            }
            Err(_) => {
                // Pre-migration database without api_tokens: fall back to READ_TOKEN for read scope.
                let legacy = env.secret("READ_TOKEN").map(|s| s.to_string()).unwrap_or_default();
                if !legacy.is_empty() && policy::same_const_time(raw, &legacy) && need.legacy_read_ok() {
                    AuthState::Allowed { token_id: "legacy_read_token".into(), scope: TokenScope::Read, legacy: true, new_origin: false }
                } else {
                    AuthState::InvalidOrUnknown
                }
            }
        }
    } else {
        AuthState::MissingBearer
    };

    let token_id = match &state {
        AuthState::Allowed { token_id, .. }
        | AuthState::Expired { token_id, .. }
        | AuthState::Revoked { token_id }
        | AuthState::ForbiddenScope { token_id, .. }
        | AuthState::RateLimited { token_id } => token_id.clone(),
        AuthState::MissingBearer | AuthState::InvalidOrUnknown => "anonymous".into(),
    };

    let rate_key = if token_id != "anonymous" {
        token_id.clone()
    } else {
        let ip = req.headers().get("cf-connecting-ip")?.unwrap_or_default();
        if ip.is_empty() {
            "anonymous".into()
        } else {
            format!("anon:{}", &policy::hash_token(&ip)[..16])
        }
    };

    if let Ok(limiter) = env.rate_limiter("API_LIMIT")
        && !limiter.limit(rate_key).await.map(|o| o.success).unwrap_or(true)
    {
        state = AuthState::RateLimited { token_id: token_id.clone() };
    }

    let audit_state = state.clone();
    let route_owned = route.to_string();
    ctx.wait_until(async move {
        let need_name = need.name();
        store::record_audit(&db, now_ms, &token_id, &route_owned, need_name, &audit_state, &country, &colo).await;
    });

    if matches!(state, AuthState::Allowed { .. }) {
        Ok(Ok(state))
    } else {
        Ok(Err(deny_response(&state)?))
    }
}
