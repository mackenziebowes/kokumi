//! /api/v1/tools: tool calls, grouped, and sites found below the fix.
use crate::days::day_before;
use crate::s;
use worker::*;

pub(super) async fn report(db: &D1Database, q: &impl Fn(&str) -> Option<String>) -> Result<Response> {
    // one row per tool call, grouped; and the public site names that came back below the fix, for the people who look at them
    let days: i64 = q("days").and_then(|v| v.parse().ok()).unwrap_or(7).clamp(1, 365);
    let from = day_before(days - 1);
    let tool = q("tool").unwrap_or_default();
    let calls = db
        .prepare("SELECT tool, day, verdict, outcome, turnstile, audience, COUNT(*) AS n FROM tool_events WHERE day >= ?1 AND (?2 = '' OR tool = ?2) \
                  GROUP BY tool, day, verdict, outcome, turnstile, audience ORDER BY day DESC, tool, n DESC")
        .bind(&[s(&from), s(&tool)])?.all().await?.results::<serde_json::Value>()?;
    let below_fix = db
        .prepare("SELECT tool, input, COUNT(*) AS checks, MAX(at) AS last_at FROM tool_events WHERE day >= ?1 AND (?2 = '' OR tool = ?2) AND verdict = 'below_fix' AND input != '' \
                  GROUP BY tool, input ORDER BY last_at DESC LIMIT 500")
        .bind(&[s(&from), s(&tool)])?.all().await?.results::<serde_json::Value>()?;
    Response::from_json(&serde_json::json!({ "from": from, "note": "calls: tool calls by verdict, what the checked site returned (outcome), the Turnstile result and who called; below_fix: public site names the tool found below the fix", "calls": calls, "below_fix": below_fix }))
}
