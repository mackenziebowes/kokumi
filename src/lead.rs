//! Contact lead intake (`POST /api/lead`, kind `"contact"`) backed by D1 `leads`.
mod parse;

use sha2::{Digest, Sha256};
use worker::wasm_bindgen::JsValue;
use worker::*;

use crate::page::cors::cors_headers;
use crate::{db_of, s};
#[allow(unused_imports)]
pub use parse::{LeadError, LeadInput, LeadKind, parse_lead};

fn json_resp(status: u16, val: &serde_json::Value, cors: Headers) -> Result<Response> {
    cors.set("content-type", "application/json")?;
    Ok(Response::from_json(val)?.with_status(status).with_headers(cors))
}

fn err_resp(status: u16, code: &str, msg: &str, cors: Headers) -> Result<Response> {
    json_resp(status, &serde_json::json!({ "error": code, "message": msg }), cors)
}

fn lead_id(now_ms: i64, email: &str, msg: &str, rand: f64) -> String {
    Sha256::digest(format!("{now_ms}\n{email}\n{msg}\n{rand}").as_bytes())
        .iter()
        .take(12)
        .map(|b| format!("{b:02x}"))
        .collect()
}

pub async fn submit(mut req: Request, env: &Env) -> Result<Response> {
    let cors = cors_headers(&req, env)?;
    if req.method() == Method::Options {
        return Ok(Response::empty()?.with_status(204).with_headers(cors));
    }
    if req.method() != Method::Post {
        cors.set("allow", "POST, OPTIONS")?;
        return err_resp(405, "method_not_allowed", "method not allowed", cors);
    }
    let ip = req.headers().get("cf-connecting-ip").ok().flatten().unwrap_or_else(|| "none".into());
    if let Ok(lim) = env.rate_limiter("LEAD_LIMIT")
        && !lim.limit(ip).await.map(|o| o.success).unwrap_or(true)
    {
        return err_resp(429, "rate_limited", "too many requests", cors);
    }
    let Ok(body) = req.json::<serde_json::Value>().await else {
        let (code, msg) = LeadError::BadJson.parts();
        return err_resp(400, code, msg, cors);
    };
    let lead = match parse_lead(&body) {
        Ok(l) => l,
        Err(e) => {
            let (code, msg) = e.parts();
            return err_resp(400, code, msg, cors);
        }
    };
    let now_ms = Date::now().as_millis() as i64;
    let id = lead_id(now_ms, &lead.email, &lead.message, worker::js_sys::Math::random());
    let payload = serde_json::json!({ "message": lead.message, "page": lead.page }).to_string();
    let res = match db_of(env) {
        Ok(db) => match db
            .prepare("INSERT INTO leads (id, kind, email, payload_json, created_at) VALUES (?1,?2,?3,?4,?5)")
            .bind(&[s(&id), s(lead.kind.name()), s(&lead.email), s(&payload), JsValue::from_f64(now_ms as f64)])
        {
            Ok(q) => q.run().await,
            Err(e) => Err(e),
        },
        Err(e) => Err(e),
    };
    if let Err(e) = res {
        crate::limits::note_write_failure(&e.to_string());
        console_error!("kokumi: lead insert failed: {e}");
        return err_resp(503, "unavailable", "lead storage is unavailable", cors);
    }
    json_resp(201, &serde_json::json!({ "ok": true, "id": id }), cors)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lead_id_is_24_hex_chars_and_ddl_matches() {
        let id = lead_id(1000, "ada@example.com", "hi", 0.5);
        assert_eq!(id.len(), 24);
        assert!(id.chars().all(|c| c.is_ascii_hexdigit()));
        let norm = |raw: &str| raw.split_whitespace().collect::<Vec<_>>().join(" ");
        let t = "CREATE TABLE IF NOT EXISTS leads ( id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('contact')), email TEXT NOT NULL, payload_json TEXT NOT NULL, created_at INTEGER NOT NULL );";
        let i = "CREATE INDEX IF NOT EXISTS leads_created_at ON leads (created_at DESC);";
        for sql in [norm(include_str!("../schema.sql")), norm(include_str!("../migrations/2026-12-02-leads.sql"))] {
            assert!(sql.contains(t) && sql.contains(i));
        }
    }
}
