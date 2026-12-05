use sha2::{Digest, Sha256};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TokenScope {
    Read,
    Config,
    Write,
    Admin,
}

/// What a route is allowed to do. Config is not a step on the read/write ladder.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Need {
    Read,
    ListConfig,
    ConfigWrite,
    Write,
}

impl Need {
    pub fn name(self) -> &'static str {
        match self {
            Self::Read => "read",
            Self::ListConfig => "read|config",
            Self::ConfigWrite => "config",
            Self::Write => "write",
        }
    }

    pub fn satisfied_by(self, scope: TokenScope) -> bool {
        match self {
            Self::Read => matches!(scope, TokenScope::Read | TokenScope::Write | TokenScope::Admin),
            Self::ListConfig => matches!(scope, TokenScope::Read | TokenScope::Config | TokenScope::Write | TokenScope::Admin),
            Self::ConfigWrite => matches!(scope, TokenScope::Config | TokenScope::Write | TokenScope::Admin),
            Self::Write => matches!(scope, TokenScope::Write | TokenScope::Admin),
        }
    }

    pub fn legacy_read_ok(self) -> bool {
        matches!(self, Self::Read | Self::ListConfig)
    }
}

impl TokenScope {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw {
            "read" => Some(Self::Read),
            "config" => Some(Self::Config),
            "write" => Some(Self::Write),
            "admin" => Some(Self::Admin),
            _ => None,
        }
    }

    #[allow(dead_code)]
    pub fn name(self) -> &'static str {
        match self {
            Self::Read => "read",
            Self::Config => "config",
            Self::Write => "write",
            Self::Admin => "admin",
        }
    }

    pub fn allows(self, required: Self) -> bool {
        match (self, required) {
            (Self::Admin, _) => true,
            (Self::Write, Self::Write | Self::Read | Self::Config) => true,
            (Self::Config, Self::Config) => true,
            (Self::Read, Self::Read) => true,
            _ => false,
        }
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
    ForbiddenScope { token_id: String, required: &'static str, actual: TokenScope },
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
    need: Need,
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
    if !need.satisfied_by(row.scope) {
        return AuthState::ForbiddenScope { token_id: row.token_id.clone(), required: need.name(), actual: row.scope };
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
#[path = "policy_test.rs"]
mod policy_test;
