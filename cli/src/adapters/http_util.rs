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

/// Reject tokens that could break out of a header line.
pub fn validate_token(token: &str) -> Result<(), ApiError> {
    if token.is_empty() || token.chars().any(|c| matches!(c, '\r' | '\n' | '\0' | '"' | '\\')) {
        Err(ApiError::Unauthorized)
    } else {
        Ok(())
    }
}

/// Write request headers to a mode-600 file for curl's `--header @file`, which keeps a
/// bearer token off the process list. The caller removes the file after curl exits.
pub fn write_header_file(headers: &[(String, String)]) -> Result<std::path::PathBuf, ApiError> {
    use std::os::unix::fs::PermissionsExt;
    let nanos = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.subsec_nanos()).unwrap_or(0);
    let path = std::env::temp_dir().join(format!("kokumi-h-{}-{nanos}", std::process::id()));
    let body: String = headers.iter().map(|(k, v)| format!("{k}: {v}\n")).collect();
    std::fs::write(&path, body).map_err(|e| ApiError::Unreachable(format!("header file: {e}")))?;
    std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o600)).map_err(|e| ApiError::Unreachable(format!("header file chmod: {e}")))?;
    Ok(path)
}
