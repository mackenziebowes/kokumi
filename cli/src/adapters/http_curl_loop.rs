use serde_json::Value;

use crate::adapters::http_curl::CurlApiAdapter;
use crate::ports::LoopApi;

use crate::adapters::http_curl_write::{parse_write_resp, post_json};
use crate::adapters::http_util::{percent_encode, validate_token, validate_url};
use crate::domain::api::ApiError;
use crate::domain::config::SiteEntry;

pub fn post_ladder(site: &SiteEntry, body: &Value, idem: &str) -> Result<Value, ApiError> {
    post_auth(site, "/api/v1/ladders", body, idem)
}

pub fn post_marker(site: &SiteEntry, body: &Value, idem: &str) -> Result<Value, ApiError> {
    post_auth(site, "/api/v1/markers", body, idem)
}

fn post_auth(site: &SiteEntry, path: &str, body: &Value, idem: &str) -> Result<Value, ApiError> {
    let (status, raw) = post_json(&site.url, path, Some(site.config_bearer().expose()), Some(idem), body)?;
    parse_write_resp(status, &raw)
}

pub fn fetch_reading(site: &SiteEntry, days: u32, path: Option<&str>) -> Result<Value, ApiError> {
    let mut q = format!("/api/v1/reading?days={}", days.clamp(1, 90));
    if let Some(p) = path.filter(|p| !p.is_empty()) { q.push_str(&format!("&path={}", percent_encode(p))); }
    crate::adapters::http_curl::CurlApiAdapter.get_json(site, &q)
}

pub fn fetch_ladder(site: &SiteEntry, name: &str, days: u32, grain: &str) -> Result<Value, ApiError> {
    let q = format!("/api/v1/ladders?name={}&days={}&grain={}", percent_encode(name), days.clamp(1, 90), percent_encode(grain));
    crate::adapters::http_curl::CurlApiAdapter.get_json(site, &q)
}

pub fn fetch_since(site: &SiteEntry, marker: &str, ladder: Option<&str>) -> Result<Value, ApiError> {
    let mut q = format!("/api/v1/since?marker={}", percent_encode(marker));
    if let Some(l) = ladder.filter(|l| !l.is_empty()) { q.push_str(&format!("&ladder={}", percent_encode(l))); }
    crate::adapters::http_curl::CurlApiAdapter.get_json(site, &q)
}

pub fn fetch_markers(site: &SiteEntry) -> Result<Value, ApiError> {
    get_bearer(site, "/api/v1/markers", site.config_bearer().expose())
}

pub fn fetch_campaign_links(site: &SiteEntry) -> Result<Value, ApiError> {
    get_bearer(site, "/api/v1/campaign-links", site.config_bearer().expose())
}

impl LoopApi for CurlApiAdapter {
    fn post_ladder(&self, s: &SiteEntry, body: &Value, k: &str) -> Result<Value, ApiError> { post_ladder(s, body, k) }
    fn post_marker(&self, s: &SiteEntry, body: &Value, k: &str) -> Result<Value, ApiError> { post_marker(s, body, k) }
    fn fetch_reading(&self, s: &SiteEntry, d: u32, p: Option<&str>) -> Result<Value, ApiError> { fetch_reading(s, d, p) }
    fn fetch_ladder(&self, s: &SiteEntry, n: &str, d: u32, g: &str) -> Result<Value, ApiError> { fetch_ladder(s, n, d, g) }
    fn fetch_since(&self, s: &SiteEntry, m: &str, l: Option<&str>) -> Result<Value, ApiError> { fetch_since(s, m, l) }
    fn fetch_markers(&self, s: &SiteEntry) -> Result<Value, ApiError> { fetch_markers(s) }
    fn fetch_campaign_links(&self, s: &SiteEntry) -> Result<Value, ApiError> { fetch_campaign_links(s) }
}

fn get_bearer(site: &SiteEntry, path: &str, bearer: &str) -> Result<Value, ApiError> {
    validate_url(&site.url)?;
    validate_token(bearer)?;
    let url = format!("{}{path}", site.url.trim().trim_end_matches('/'));
    let mut child = std::process::Command::new("curl")
        .args(["-sS", "--max-time", "15", "-K", "-", "-w", "\n%{http_code}", &url])
        .stdin(std::process::Stdio::piped()).stdout(std::process::Stdio::piped()).stderr(std::process::Stdio::piped())
        .spawn().map_err(|e| ApiError::Unreachable(format!("curl spawn: {e}")))?;
    if let Some(mut stdin) = child.stdin.take() {
        use std::io::Write;
        stdin.write_all(format!("header = \"Authorization: Bearer {bearer}\"\n").as_bytes()).map_err(|e| ApiError::Unreachable(format!("curl stdin: {e}")))?;
    }
    let output = child.wait_with_output().map_err(|e| ApiError::Unreachable(format!("curl run: {e}")))?;
    if !output.status.success() { return Err(ApiError::Unreachable(String::from_utf8_lossy(&output.stderr).trim().into())); }
    let raw = String::from_utf8_lossy(&output.stdout);
    let (body, code) = raw.rsplit_once('\n').ok_or_else(|| ApiError::Decode("missing HTTP status line".into()))?;
    let status: u16 = code.trim().parse().map_err(|_| ApiError::Decode(format!("invalid status `{code}`")))?;
    match status {
        401 => Err(ApiError::Unauthorized),
        403 => Err(ApiError::ForbiddenScope),
        429 => Err(ApiError::RateLimited),
        s if !(200..300).contains(&s) => Err(ApiError::HttpStatus { status: s, body: body.chars().take(200).collect() }),
        _ => serde_json::from_str(body).map_err(|e| ApiError::Decode(e.to_string())),
    }
}
