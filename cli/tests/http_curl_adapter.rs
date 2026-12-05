use std::io::{Read, Write};
use std::net::TcpListener;
use std::thread;

use kokumi_cli::adapters::http_curl::CurlApiAdapter;
use kokumi_cli::domain::api::ApiError;
use kokumi_cli::domain::config::{SecretToken, SiteEntry};
use kokumi_cli::ports::ApiPort;

fn serve_once(status_line: &str, body: &str) -> (String, thread::JoinHandle<String>) {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let addr = listener.local_addr().unwrap();
    let resp = format!("HTTP/1.1 {status_line}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}", body.len());
    let handle = thread::spawn(move || {
        let (mut stream, _) = listener.accept().unwrap();
        let mut buf = [0u8; 2048];
        let n = stream.read(&mut buf).unwrap_or(0);
        let _ = stream.write_all(resp.as_bytes());
        String::from_utf8_lossy(&buf[..n]).into_owned()
    });
    (format!("http://127.0.0.1:{}", addr.port()), handle)
}

fn site(url: String, token: &str) -> SiteEntry {
    SiteEntry { url, token: SecretToken::new(token), write_token: None, config_token: None }
}

fn with_server<R>(status_line: &str, body: &str, f: impl FnOnce(SiteEntry) -> R) -> (R, String) {
    let (url, handle) = serve_once(status_line, body);
    let res = f(site(url, "tok"));
    (res, handle.join().unwrap())
}

#[test]
fn fetches_counts_and_sends_bearer_header_over_stdin() {
    let (url, req_handle) = serve_once("200 OK", r#"{"from":"2026-11-23","edge":[],"beacon":[],"beacon_by_day":[]}"#);
    let res = CurlApiAdapter.fetch_counts(&site(url, "test-token-123"), 7).unwrap();
    assert_eq!(res.from, "2026-11-23");
    let req = req_handle.join().unwrap();
    assert!(req.contains("GET /api/v1/counts?days=7"));
    assert!(req.to_ascii_lowercase().contains("authorization: bearer test-token-123"));
}

#[test]
fn posts_the_body_as_the_body_not_as_curl_config() {
    // The real bug this catches: `-K -` and `--data-binary @-` cannot share one stdin,
    // so the JSON payload was being read as curl config options and the request never went out.
    let (res, req) = with_server("200 OK", r#"{"ok":true}"#, |s| CurlApiAdapter.send_synthetic_hit(&s, "view-9", "/probe"));
    res.unwrap();
    assert!(req.contains("POST /api/hit"));
    assert!(req.contains("\"view\":\"view-9\""));
    assert!(req.to_ascii_lowercase().contains("content-type: application/json"));
    // The beacon takes no bearer: the assertion is that none leaks, not that one is present.
    assert!(!req.to_ascii_lowercase().contains("authorization:"));
}

#[test]
fn maps_401_500_and_bad_json_errors() {
    assert_eq!(with_server("401 Unauthorized", "nope", |s| CurlApiAdapter.fetch_views(&s, 7)).0, Err(ApiError::Unauthorized));
    assert_eq!(with_server("403 Forbidden", "scope", |s| CurlApiAdapter.fetch_views(&s, 7)).0, Err(ApiError::ForbiddenScope));
    assert_eq!(with_server("429 Too Many Requests", "slow down", |s| CurlApiAdapter.fetch_views(&s, 7)).0, Err(ApiError::RateLimited));
    assert_eq!(with_server("500 Internal Server Error", "boom", |s| CurlApiAdapter.fetch_views(&s, 7)).0, Err(ApiError::HttpStatus { status: 500, body: "boom".into() }));
    assert!(matches!(with_server("200 OK", "not-json", |s| CurlApiAdapter.fetch_views(&s, 7)).0, Err(ApiError::Decode(_))));

    let priv_res = with_server("200 OK", r#"{"config":{"raw_ip_opt_in":false},"rows":[{"name":"Edge counts","keeps":"k","omits":"o"}]}"#, |s| CurlApiAdapter.fetch_privacy(&s)).0.unwrap();
    assert!(!priv_res.config.raw_ip_opt_in && priv_res.rows.len() == 1);

    assert_eq!(with_server("404 Not Found", "missing", |s| CurlApiAdapter.fetch_health(&s)).0.unwrap(), None);
    assert!(with_server("200 OK", r#"{"canary":{"ok":true,"checked":4,"failures":[]},"limits":null}"#, |s| CurlApiAdapter.fetch_health(&s)).0.unwrap().unwrap().canary.ok);
    assert_eq!(with_server("200 OK", r#"{"posts":[{"path":"/blog/hi","title":"Hi","published_at":"2026-11-25T16:00:00Z","label":"post"}],"truncated":false}"#, |s| CurlApiAdapter.fetch_posts(&s, None)).0.unwrap().posts.len(), 1);

    let (posts, req8) = with_server("200 OK", r#"{"posts":[],"truncated":false}"#, |s| CurlApiAdapter.fetch_posts(&s, Some("/blog/a b?c=1&d=2")));
    assert_eq!(posts.unwrap().posts.len(), 0);
    assert!(req8.contains("GET /api/v1/posts?path=%2Fblog%2Fa%20b%3Fc%3D1%26d%3D2 "));
}

#[test]
fn rejects_non_https_urls_and_injectable_tokens() {
    assert!(matches!(CurlApiAdapter.fetch_counts(&site("http://example.com".into(), "tok"), 7), Err(ApiError::Unreachable(_))));
    assert_eq!(CurlApiAdapter.fetch_counts(&site("https://example.com".into(), "bad\ntoken"), 7), Err(ApiError::Unauthorized));
    assert_eq!(CurlApiAdapter.fetch_counts(&site("https://example.com".into(), "bad\"token"), 7), Err(ApiError::Unauthorized));
}
