use super::campaign::RedirectTarget;

pub fn normalize_segment(raw: &str) -> Option<String> {
    let s = raw.trim().to_ascii_lowercase();
    let ok = !s.is_empty()
        && s.len() <= 40
        && s.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'_' || b == b'-');
    if ok { Some(s) } else { None }
}

pub fn parse_link_key(raw: &str) -> Option<(String, String)> {
    let (ch, slug) = raw.trim().split_once('/')?;
    Some((normalize_segment(ch)?, normalize_segment(slug)?))
}

pub fn normalize_utm_value(raw: &str) -> String {
    raw.trim()
        .to_ascii_lowercase()
        .chars()
        .filter_map(|c| {
            if c.is_ascii_lowercase() || c.is_ascii_digit() || matches!(c, '.' | '_' | '-') {
                Some(c)
            } else if c.is_whitespace() {
                Some('-')
            } else {
                None
            }
        })
        .take(40)
        .collect()
}

pub fn parse_allowed_origins(raw: &str) -> Vec<String> {
    raw.split(',')
        .map(|s| s.trim().trim_end_matches('/').to_ascii_lowercase())
        .filter(|s| !s.is_empty())
        .collect()
}

pub fn validate_redirect_target(raw: &str, allowed_origins: &[&str]) -> Result<RedirectTarget, &'static str> {
    if raw.chars().any(|c| c.is_control()) || raw.contains('\\') {
        return Err("target_path contains forbidden control or escape characters");
    }
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed.chars().count() > 512 {
        return Err("target_path must be 1..=512 characters");
    }
    let lower = trimmed.to_ascii_lowercase();
    if lower.starts_with("javascript:") || lower.starts_with("data:") || lower.starts_with("vbscript:") {
        return Err("target_path scheme is forbidden");
    }
    if trimmed.starts_with("//") {
        return Err("protocol-relative target_path is forbidden");
    }
    if trimmed.starts_with('/') {
        return Ok(RedirectTarget::RelativePath { path: trimmed.to_string() });
    }
    let (scheme, rest) = trimmed.split_once("://").ok_or("target_path must start with '/' or an allowlisted origin")?;
    let scheme = scheme.to_ascii_lowercase();
    if scheme != "http" && scheme != "https" {
        return Err("target_path scheme must be http or https");
    }
    let auth_end = rest.find(['/', '?', '#']).unwrap_or(rest.len());
    let authority = &rest[..auth_end];
    if authority.is_empty() || authority.contains('@') {
        return Err("target_path origin is invalid");
    }
    let origin = format!("{scheme}://{}", authority.to_ascii_lowercase());
    let allowed = allowed_origins
        .iter()
        .any(|o| o.trim().trim_end_matches('/').eq_ignore_ascii_case(&origin));
    if allowed {
        Ok(RedirectTarget::AllowlistedOriginUrl { url: trimmed.to_string() })
    } else {
        Err("target_path origin is not in ALLOWED_ORIGINS")
    }
}
