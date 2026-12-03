//! Collector-boundary canonical host guard to prevent staging/localhost writes to prod D1.
use worker::*;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum HostMode {
    Live,
    NonCanonicalDryRun,
}

pub fn normalize_host(raw: &str) -> String {
    let trimmed = raw.trim().to_ascii_lowercase();
    let no_scheme = trimmed
        .strip_prefix("https://")
        .or_else(|| trimmed.strip_prefix("http://"))
        .unwrap_or(&trimmed);
    let authority = no_scheme.split('/').next().unwrap_or("");
    let host = if authority.starts_with('[') {
        authority.split(']').next().unwrap_or("").trim_start_matches('[')
    } else {
        authority.split(':').next().unwrap_or("")
    };
    host.strip_prefix("www.").unwrap_or(host).to_string()
}

pub fn evaluate_host(canonical_host: Option<&str>, req_host: &str, origin_or_referer: Option<&str>) -> HostMode {
    let Some(canon_raw) = canonical_host.map(str::trim).filter(|s| !s.is_empty()) else {
        return HostMode::Live;
    };
    let canon = normalize_host(canon_raw);
    if canon.is_empty() {
        return HostMode::Live;
    }
    let observed = origin_or_referer
        .map(normalize_host)
        .filter(|h| !h.is_empty())
        .unwrap_or_else(|| normalize_host(req_host));
    if observed == canon {
        HostMode::Live
    } else {
        HostMode::NonCanonicalDryRun
    }
}

pub fn host_mode(env: &Env, req: &Request, url: &Url) -> HostMode {
    let canon = env.var("CANONICAL_HOST").ok().map(|v| v.to_string());
    let origin_or_ref = req
        .headers()
        .get("origin")
        .ok()
        .flatten()
        .or_else(|| req.headers().get("referer").ok().flatten());
    evaluate_host(canon.as_deref(), url.host_str().unwrap_or(""), origin_or_ref.as_deref())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn guards_non_canonical_hosts_and_normalizes_www() {
        assert_eq!(evaluate_host(None, "localhost:4321", None), HostMode::Live);
        assert_eq!(evaluate_host(Some("timelessphoto.ca"), "www.timelessphoto.ca", None), HostMode::Live);
        assert_eq!(
            evaluate_host(Some("timelessphoto.ca"), "kokumi.workers.dev", Some("https://timelessphoto.ca/contact")),
            HostMode::Live
        );
        assert_eq!(
            evaluate_host(Some("timelessphoto.ca"), "timelessphoto.ca", Some("https://preview.pages.dev")),
            HostMode::NonCanonicalDryRun
        );
        assert_eq!(
            evaluate_host(Some("timelessphoto.ca"), "staging.timelessphoto.ca", None),
            HostMode::NonCanonicalDryRun
        );
        assert_eq!(
            evaluate_host(Some("timelessphoto.ca"), "localhost:4321", None),
            HostMode::NonCanonicalDryRun
        );
    }
}
