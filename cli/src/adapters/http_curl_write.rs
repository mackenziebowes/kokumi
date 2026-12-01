use std::io::Write;
use std::process::{Command, Stdio};

use serde::Serialize;

use crate::adapters::http_util::{validate_token, validate_url, write_header_file};
use crate::domain::api::ApiError;
use crate::domain::config::SiteEntry;
use crate::domain::goals::GoalDef;
use crate::domain::import::{ImportRow, ImportSource};

pub fn post_json<B: Serialize>(
    base_url: &str,
    path: &str,
    bearer: Option<&str>,
    idem_key: Option<&str>,
    body: &B,
) -> Result<(u16, String), ApiError> {
    validate_url(base_url)?;
    if let Some(tok) = bearer {
        validate_token(tok)?;
    }
    if let Some(k) = idem_key {
        validate_token(k)?;
    }
    let url = format!("{}{path}", base_url.trim().trim_end_matches('/'));
    let payload = serde_json::to_string(body).map_err(|e| ApiError::Decode(e.to_string()))?;

    // Headers go through `-H @file`, not `-K -`: config-from-stdin and `--data-binary @-`
    // cannot share one stdin, so the payload would be read as curl config options.
    // The file holds the bearer token, so it is mode 600 and removed before returning.
    let mut headers = vec![("Content-Type".to_string(), "application/json".to_string())];
    if let Some(tok) = bearer {
        headers.push(("Authorization".to_string(), format!("Bearer {tok}")));
    }
    if let Some(k) = idem_key {
        headers.push(("Idempotency-Key".to_string(), k.to_string()));
    }
    let header_path = write_header_file(&headers)?;

    let run = || -> Result<(u16, String), ApiError> {
        let mut child = Command::new("curl")
            .args(["-sS", "--max-time", "15", "-X", "POST", "--header", &format!("@{}", header_path.display()), "--data-binary", "@-", "-w", "\n%{http_code}", &url])
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|e| ApiError::Unreachable(format!("curl spawn: {e}")))?;

        if let Some(mut stdin) = child.stdin.take() {
            let _ = stdin.write_all(payload.as_bytes());
        }

        let output = child.wait_with_output().map_err(|e| ApiError::Unreachable(format!("curl run: {e}")))?;
        if !output.status.success() {
            return Err(ApiError::Unreachable(String::from_utf8_lossy(&output.stderr).trim().into()));
        }
        let raw = String::from_utf8_lossy(&output.stdout);
        let (resp_body, code_str) = raw.rsplit_once('\n').ok_or_else(|| ApiError::Decode("missing HTTP status line".into()))?;
        let status: u16 = code_str.trim().parse().map_err(|_| ApiError::Decode(format!("invalid status `{code_str}`")))?;
        Ok((status, resp_body.to_string()))
    };
    let result = run();
    let _ = std::fs::remove_file(&header_path);
    result
}

fn parse_write_resp(status: u16, body: &str) -> Result<serde_json::Value, ApiError> {
    match status {
        401 => Err(ApiError::Unauthorized),
        403 => Err(ApiError::ForbiddenScope),
        429 => Err(ApiError::RateLimited),
        s if !(200..300).contains(&s) => Err(ApiError::HttpStatus { status: s, body: body.chars().take(200).collect() }),
        _ => serde_json::from_str(body).map_err(|e| ApiError::Decode(e.to_string())),
    }
}

pub fn post_goal(site: &SiteEntry, goal: &GoalDef, idem_key: &str) -> Result<serde_json::Value, ApiError> {
    let tok = site.write_or_read_token().expose();
    let (status, body) = post_json(&site.url, "/api/v1/goals", Some(tok), Some(idem_key), goal)?;
    parse_write_resp(status, &body)
}

pub fn post_import(
    site: &SiteEntry,
    source: ImportSource,
    rows: &[ImportRow],
    idem_key: &str,
) -> Result<serde_json::Value, ApiError> {
    let tok = site.write_or_read_token().expose();
    let payload = serde_json::json!({ "source": source.name(), "rows": rows });
    let (status, body) = post_json(&site.url, "/api/v1/import", Some(tok), Some(idem_key), &payload)?;
    parse_write_resp(status, &body)
}

pub fn send_synthetic_hit(site: &SiteEntry, view_id: &str, path: &str) -> Result<(), ApiError> {
    let payload = serde_json::json!({
        "view": view_id,
        "path": path,
        "ref": "kokumi-verify",
        "referrer": "",
        "screen": "1280x800",
        "language": "en",
        "device": "desktop"
    });
    let (status, body) = post_json(&site.url, "/api/hit", None, None, &payload)?;
    if (200..300).contains(&status) {
        Ok(())
    } else {
        Err(ApiError::HttpStatus { status, body: body.chars().take(200).collect() })
    }
}

/// Confirm the remaining `read` token returns 403 on write endpoints without mutating D1.
pub fn probe_write_forbidden(site: &SiteEntry) -> Result<bool, ApiError> {
    let probe = serde_json::json!({ "name": "", "kind": "page_reached", "target": "/" });
    let (status, body) = post_json(&site.url, "/api/v1/goals", Some(site.token.expose()), None, &probe)?;
    match status {
        403 => Ok(true),
        401 => Err(ApiError::Unauthorized),
        429 => Err(ApiError::RateLimited),
        400 => Ok(false),
        s => Err(ApiError::HttpStatus { status: s, body: body.chars().take(200).collect() }),
    }
}
