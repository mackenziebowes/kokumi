use sha2::{Digest, Sha256};

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum TokenScope {
    Read,
    Write,
    Admin,
}

impl TokenScope {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw {
            "read" => Some(Self::Read),
            "write" => Some(Self::Write),
            "admin" => Some(Self::Admin),
            _ => None,
        }
    }

    pub fn name(self) -> &'static str {
        match self {
            Self::Read => "read",
            Self::Write => "write",
            Self::Admin => "admin",
        }
    }

    pub fn allows(self, required: Self) -> bool {
        self >= required
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct StoredToken {
    pub token_id: String,
    pub scope: TokenScope,
    pub expires_at: Option<i64>,
    pub revoked_at: Option<i64>,
    pub last_country: Option<String>,
    pub last_colo: Option<String>,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum AuthState {
    Allowed { token_id: String, scope: TokenScope, legacy: bool, new_origin: bool },
    MissingBearer,
    InvalidOrUnknown,
    Expired { token_id: String, expired_at: i64 },
    Revoked { token_id: String },
    ForbiddenScope { token_id: String, required: TokenScope, actual: TokenScope },
    RateLimited { token_id: String },
}

impl AuthState {
    pub fn outcome(&self) -> &'static str {
        match self {
            Self::Allowed { .. } => "allowed",
            Self::MissingBearer => "missing_bearer",
            Self::InvalidOrUnknown => "denied",
            Self::Expired { .. } => "expired",
            Self::Revoked { .. } => "revoked",
            Self::ForbiddenScope { .. } => "forbidden",
            Self::RateLimited { .. } => "rate_limited",
        }
    }

    pub fn status(&self) -> u16 {
        match self {
            Self::Allowed { .. } => 200,
            Self::MissingBearer | Self::InvalidOrUnknown | Self::Expired { .. } | Self::Revoked { .. } => 401,
            Self::ForbiddenScope { .. } => 403,
            Self::RateLimited { .. } => 429,
        }
    }
}

pub fn hash_token(raw: &str) -> String {
    Sha256::digest(raw.as_bytes()).iter().map(|b| format!("{b:02x}")).collect()
}

pub fn same_const_time(a: &str, b: &str) -> bool {
    a.len() == b.len() && a.bytes().zip(b.bytes()).fold(0u8, |acc, (x, y)| acc | (x ^ y)) == 0
}

pub fn evaluate_token(
    row: &StoredToken,
    required: TokenScope,
    now_ms: i64,
    country: &str,
    colo: &str,
) -> AuthState {
    if row.revoked_at.is_some() {
        return AuthState::Revoked { token_id: row.token_id.clone() };
    }
    if let Some(exp) = row.expires_at
        && now_ms >= exp
    {
        return AuthState::Expired { token_id: row.token_id.clone(), expired_at: exp };
    }
    if !row.scope.allows(required) {
        return AuthState::ForbiddenScope { token_id: row.token_id.clone(), required, actual: row.scope };
    }
    let changed_country = row.last_country.as_deref().is_some_and(|c| !c.is_empty() && c != country);
    let changed_colo = row.last_colo.as_deref().is_some_and(|c| !c.is_empty() && c != colo);
    AuthState::Allowed {
        token_id: row.token_id.clone(),
        scope: row.scope,
        legacy: false,
        new_origin: changed_country || changed_colo,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn scope_hierarchy_and_token_states_work() {
        assert!(TokenScope::Admin.allows(TokenScope::Read));
        assert!(TokenScope::Write.allows(TokenScope::Read));
        assert!(!TokenScope::Read.allows(TokenScope::Write));
        assert!(same_const_time("abc", "abc") && !same_const_time("abc", "abd"));
        assert_eq!(hash_token("kkm_test").len(), 64);

        let tok = StoredToken {
            token_id: "kkm_1".into(), scope: TokenScope::Read,
            expires_at: Some(2000), revoked_at: None,
            last_country: Some("CA".into()), last_colo: Some("YVR".into()),
        };
        assert!(matches!(evaluate_token(&tok, TokenScope::Read, 1000, "CA", "YVR"), AuthState::Allowed { new_origin: false, .. }));
        assert!(matches!(evaluate_token(&tok, TokenScope::Read, 1000, "US", "LAX"), AuthState::Allowed { new_origin: true, .. }));
        assert!(matches!(evaluate_token(&tok, TokenScope::Write, 1000, "CA", "YVR"), AuthState::ForbiddenScope { .. }));
        assert!(matches!(evaluate_token(&tok, TokenScope::Read, 3000, "CA", "YVR"), AuthState::Expired { .. }));
    }

    #[test]
    fn schema_and_migration_both_define_scoped_token_tables() {
        for sql in [include_str!("../../schema.sql"), include_str!("../../migrations/2026-12-01-scoped-tokens.sql")] {
            assert!(sql.contains("CREATE TABLE IF NOT EXISTS api_tokens"));
            assert!(sql.contains("CREATE TABLE IF NOT EXISTS api_audit_log"));
            assert!(sql.contains("scope IN ('read', 'write', 'admin')"));
        }
    }
}
