use std::io::Write;
use std::process::{Command, Stdio};

use serde::de::DeserializeOwned;

use crate::adapters::http_curl_write;
use crate::adapters::http_util::{percent_encode, validate_token, validate_url};
use crate::domain::api::{ApiError, CitationsResponse, CountsResponse, PostsResponse, ViewsResponse, WorkerHealthResponse};
use crate::domain::config::SiteEntry;
use crate::domain::goals::GoalDef;
use crate::domain::import::{ImportRow, ImportSource};
use crate::domain::privacy::PrivacyResponse;
use crate::ports::ApiPort;

/// HTTP adapter delegating TLS requests to `curl` with bearer auth passed via stdin (`-K -`).
pub struct CurlApiAdapter;

impl CurlApiAdapter {
    fn get_json<T: DeserializeOwned>(&self, site: &SiteEntry, path_and_query: &str) -> Result<T, ApiError> {
        validate_url(&site.url)?;
        validate_token(site.token.expose())?;

        let url = format!("{}{path_and_query}", site.url.trim().trim_end_matches('/'));

        let mut child = Command::new("curl")
            .args(["-sS", "--max-time", "15", "-K", "-", "-w", "\n%{http_code}", &url])
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|e| ApiError::Unreachable(format!("curl spawn: {e}")))?;

        if let Some(mut stdin) = child.stdin.take() {
            let line = format!("header = \"Authorization: Bearer {}\"\n", site.token.expose());
            stdin.write_all(line.as_bytes()).map_err(|e| ApiError::Unreachable(format!("curl stdin: {e}")))?;
        }

        let output = child.wait_with_output().map_err(|e| ApiError::Unreachable(format!("curl run: {e}")))?;
        if !output.status.success() {
            return Err(ApiError::Unreachable(String::from_utf8_lossy(&output.stderr).trim().into()));
        }

        let raw = String::from_utf8_lossy(&output.stdout);
        let (body, code_str) = raw.rsplit_once('\n').ok_or_else(|| ApiError::Decode("missing HTTP status line from curl".into()))?;
        let status: u16 = code_str.trim().parse().map_err(|_| ApiError::Decode(format!("invalid HTTP status `{code_str}`")))?;

        match status {
            401 => return Err(ApiError::Unauthorized),
            403 => return Err(ApiError::ForbiddenScope),
            429 => return Err(ApiError::RateLimited),
            s if !(200..300).contains(&s) => {
                return Err(ApiError::HttpStatus { status: s, body: body.chars().take(200).collect() });
            }
            _ => {}
        }

        serde_json::from_str(body).map_err(|e| ApiError::Decode(e.to_string()))
    }
}

impl ApiPort for CurlApiAdapter {
    fn fetch_counts(&self, site: &SiteEntry, days: u32) -> Result<CountsResponse, ApiError> {
        self.get_json(site, &format!("/api/v1/counts?days={days}"))
    }

    fn fetch_views(&self, site: &SiteEntry, days: u32) -> Result<ViewsResponse, ApiError> {
        self.get_json(site, &format!("/api/v1/views?days={days}"))
    }

    fn fetch_privacy(&self, site: &SiteEntry) -> Result<PrivacyResponse, ApiError> {
        self.get_json(site, "/api/v1/privacy")
    }

    fn fetch_health(&self, site: &SiteEntry) -> Result<Option<WorkerHealthResponse>, ApiError> {
        match self.get_json(site, "/api/v1/health") {
            Ok(h) => Ok(Some(h)),
            Err(ApiError::HttpStatus { status: 404, .. }) => Ok(None),
            Err(err) => Err(err),
        }
    }

    fn fetch_posts(&self, site: &SiteEntry, path: Option<&str>) -> Result<PostsResponse, ApiError> {
        let query = path.filter(|p| !p.is_empty()).map(|p| format!("?path={}", percent_encode(p))).unwrap_or_default();
        self.get_json(site, &format!("/api/v1/posts{query}"))
    }

    fn fetch_citations(&self, site: &SiteEntry, days: u32, state: Option<&str>, meta: bool) -> Result<CitationsResponse, ApiError> {
        let mut q = format!("/api/v1/citations?days={}", days.clamp(1, 90));
        if let Some(st) = state { q.push_str(&format!("&state={}", percent_encode(st))); }
        if meta { q.push_str("&meta=1"); }
        self.get_json(site, &q)
    }

    fn post_goal(&self, site: &SiteEntry, goal: &GoalDef, idem_key: &str) -> Result<serde_json::Value, ApiError> {
        http_curl_write::post_goal(site, goal, idem_key)
    }

    fn post_import(&self, site: &SiteEntry, source: ImportSource, rows: &[ImportRow], idem_key: &str) -> Result<serde_json::Value, ApiError> {
        http_curl_write::post_import(site, source, rows, idem_key)
    }

    fn send_synthetic_hit(&self, site: &SiteEntry, view_id: &str, path: &str) -> Result<(), ApiError> {
        http_curl_write::send_synthetic_hit(site, view_id, path)
    }

    fn probe_write_forbidden(&self, site: &SiteEntry) -> Result<bool, ApiError> {
        http_curl_write::probe_write_forbidden(site)
    }
}
