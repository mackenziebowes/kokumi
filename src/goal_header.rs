//! Server-side conversion goal capture (`x-kokumi-goal` header) with strip-before-send.
use worker::*;

use crate::{db_of, limits, s, today};

fn valid_goal_name(raw: &str) -> bool {
    let n = raw.chars().count();
    (1..=80).contains(&n)
        && raw.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '.' | ':'))
}

pub fn parse_goal_header(raw: &str) -> Vec<String> {
    let mut out = Vec::new();
    for part in raw.split(',') {
        let trimmed = part.trim();
        if valid_goal_name(trimmed) && !out.iter().any(|existing| existing == trimmed) {
            out.push(trimmed.to_string());
        }
    }
    out
}

pub async fn strip_goal_header(mut resp: Response) -> Result<(Response, Vec<String>)> {
    let raw = resp.headers().get("x-kokumi-goal").ok().flatten();
    let Some(val) = raw else {
        return Ok((resp, Vec::new()));
    };
    let goals = parse_goal_header(&val);
    let status = resp.status_code();
    let headers = Headers::new();
    for (k, v) in resp.headers().entries() {
        if !k.eq_ignore_ascii_case("x-kokumi-goal") {
            let _ = headers.set(&k, &v);
        }
    }
    let bytes = resp.bytes().await?;
    let clean = Response::from_bytes(bytes)?.with_status(status).with_headers(headers);
    Ok((clean, goals))
}

pub async fn write_server_goals(db: &D1Database, day: &str, path: &str, at_ms: u64, goals: &[String]) {
    if goals.is_empty() {
        return;
    }
    let clean_path: String = path.split(['?', '#']).next().unwrap_or("/").chars().take(200).collect();
    let stmts: Vec<D1PreparedStatement> = goals
        .iter()
        .enumerate()
        .filter_map(|(idx, goal)| {
            let view = format!("srv-{at_ms}-{idx}");
            db.prepare(
                "INSERT INTO component_events (view, day, path, component, area, section, kind, n, ms) VALUES (?1,?2,?3,?4,?5,?6,?7,1,0) \
                 ON CONFLICT (view, component, area, section, kind) DO UPDATE SET n = n + 1",
            )
            .bind(&[s(&view), s(day), s(&clean_path), s(goal), s("server"), s("header"), s("submitted")])
            .ok()
        })
        .collect();
    if !stmts.is_empty()
        && let Err(err) = db.batch(stmts).await
    {
        limits::note_write_failure(&err.to_string());
        console_error!("kokumi: dropped server goal ({clean_path}): {err}");
    }
}

pub fn record_server_goals(env: &Env, ctx: &Context, path: &str, goals: Vec<String>) {
    if goals.is_empty() {
        return;
    }
    let Ok(db) = db_of(env) else { return };
    let day = today();
    let path = path.to_string();
    let at_ms = Date::now().as_millis();
    ctx.wait_until(async move {
        write_server_goals(&db, &day, &path, at_ms, &goals).await;
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_and_deduplicates_valid_goal_headers() {
        assert_eq!(
            parse_goal_header("contact_submitted, newsletter-join, contact_submitted"),
            vec!["contact_submitted".to_string(), "newsletter-join".to_string()]
        );
        assert!(parse_goal_header("bad goal!, <script>").is_empty());
        assert_eq!(parse_goal_header("lead:ok"), vec!["lead:ok".to_string()]);
    }
}
