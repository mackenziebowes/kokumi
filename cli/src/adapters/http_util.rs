use crate::domain::api::ApiError;

/// Percent-encode a query parameter value per RFC 3986 unreserved bytes.
pub fn percent_encode(raw: &str) -> String {
    let mut out = String::with_capacity(raw.len());
    for b in raw.bytes() {
        if b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.' | b'~') {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{b:02X}"));
        }
    }
    out
}

/// Require HTTPS except for explicit localhost development endpoints.
pub fn validate_url(url: &str) -> Result<(), ApiError> {
    let trimmed = url.trim();
    let allowed = trimmed.starts_with("https://")
        || trimmed.starts_with("http://127.0.0.1:")
        || trimmed.starts_with("http://127.0.0.1/")
        || trimmed == "http://127.0.0.1"
        || trimmed.starts_with("http://localhost:")
        || trimmed.starts_with("http://localhost/")
        || trimmed == "http://localhost"
        || trimmed.starts_with("http://[::1]:")
        || trimmed.starts_with("http://[::1]/")
        || trimmed == "http://[::1]";
    if allowed {
        Ok(())
    } else {
        Err(ApiError::Unreachable("site URL must use https:// (or http://localhost for local dev)".into()))
    }
}

/// Reject tokens that could break out of curl `-K` header syntax.
pub fn validate_token(token: &str) -> Result<(), ApiError> {
    if token.is_empty() || token.chars().any(|c| matches!(c, '\r' | '\n' | '\0' | '"' | '\\')) {
        Err(ApiError::Unauthorized)
    } else {
        Ok(())
    }
}
