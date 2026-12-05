//! Hashed D1 tokens. The raw bearer is shown once; only the hash is stored.
use sha2::{Digest, Sha256};

pub fn hash_token(raw: &str) -> String {
    Sha256::digest(raw.as_bytes()).iter().map(|b| format!("{b:02x}")).collect()
}

pub fn parse_scope(raw: &str) -> Option<&'static str> {
    match raw.trim() {
        "read" => Some("read"),
        "config" => Some("config"),
        "write" => Some("write"),
        "admin" => Some("admin"),
        _ => None,
    }
}

/// `30d`, `12h`, or `45m` as milliseconds.
pub fn parse_ttl_ms(raw: &str) -> Option<i64> {
    let raw = raw.trim();
    let (num, unit) = raw.split_at(raw.len().saturating_sub(1));
    let n: i64 = num.parse().ok()?;
    if n < 1 { return None; }
    match unit {
        "d" => Some(n.saturating_mul(86_400_000)),
        "h" => Some(n.saturating_mul(3_600_000)),
        "m" => Some(n.saturating_mul(60_000)),
        _ => None,
    }
}

pub fn clean_label(raw: &str) -> Result<String, &'static str> {
    let label = raw.trim();
    if label.is_empty() || label.chars().count() > 60 {
        return Err("label must be 1..=60 characters");
    }
    if !label.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, ' ' | '.' | '_' | '-')) {
        return Err("label may use letters, numbers, spaces, dots, underscores, and hyphens");
    }
    Ok(label.to_string())
}

pub struct Minted {
    pub token_id: String,
    pub raw: String,
    pub sql: String,
    pub expires_at: Option<i64>,
}

pub fn mint_sql(scope: &str, label: &str, now_ms: i64, ttl_ms: Option<i64>, entropy: &[u8; 16]) -> Result<Minted, &'static str> {
    let label = clean_label(label)?;
    let hex: String = entropy.iter().map(|b| format!("{b:02x}")).collect();
    let raw = format!("kkm_{hex}");
    let token_id = format!("tok_{}", &hex[..8]);
    let hash = hash_token(&raw);
    let expires_at = ttl_ms.map(|t| now_ms.saturating_add(t));
    let exp = expires_at.map(|v| v.to_string()).unwrap_or_else(|| "NULL".into());
    let sql = format!(
        "INSERT INTO api_tokens (token_id, token_hash, scope, label, created_at, expires_at) VALUES ('{token_id}', '{hash}', '{scope}', '{label}', {now_ms}, {exp});"
    );
    if sql.contains(&raw) { return Err("refusing to store a raw token"); }
    Ok(Minted { token_id, raw, sql, expires_at })
}

pub fn revoke_sql(id: &str, now_ms: i64) -> Result<String, &'static str> {
    if id.is_empty() || id.len() > 64 || !id.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-') {
        return Err("token id must be 1..=64 chars [A-Za-z0-9_-]");
    }
    Ok(format!("UPDATE api_tokens SET revoked_at = {now_ms} WHERE token_id = '{id}' AND revoked_at IS NULL RETURNING token_id;"))
}

pub const LIST_SQL: &str = "SELECT token_id, scope, label, created_at, expires_at, revoked_at FROM api_tokens ORDER BY created_at DESC LIMIT 200;";

pub fn d1_rows(stdout: &str) -> Result<Vec<serde_json::Value>, String> {
    let v: serde_json::Value = serde_json::from_str(stdout.trim()).map_err(|e| format!("could not read wrangler json: {e}"))?;
    let block = v.as_array().and_then(|a| a.first()).cloned().unwrap_or(v);
    if block.get("success").and_then(|s| s.as_bool()) == Some(false) {
        return Err("wrangler d1 execute reported failure".into());
    }
    Ok(block.get("results").and_then(|r| r.as_array()).cloned().unwrap_or_default())
}

pub fn read_entropy() -> Result<[u8; 16], String> {
    let mut buf = [0u8; 16];
    let mut file = std::fs::File::open("/dev/urandom").map_err(|e| format!("urandom: {e}"))?;
    std::io::Read::read_exact(&mut file, &mut buf).map_err(|e| format!("urandom: {e}"))?;
    Ok(buf)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sql_stores_the_hash_and_matches_the_worker() {
        let minted = mint_sql("config", "owner agent", 1_000, Some(3_600_000), &[7u8; 16]).unwrap();
        assert!(!minted.sql.contains(&minted.raw));
        assert!(minted.sql.contains(&hash_token(&minted.raw)));
        assert_eq!(hash_token("kkm_test"), "0dba02119e3e002deaa7b308c918c79b553a931e7ae75503dff646c87bedf226");
        assert_eq!(parse_ttl_ms("30d"), Some(30 * 86_400_000));
        assert!(clean_label("drop'; table").is_err());
        assert!(revoke_sql("tok_abcd", 5).unwrap().contains("tok_abcd"));
        assert!(revoke_sql("tok';drop", 5).is_err());
    }
}
