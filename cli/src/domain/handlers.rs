use crate::domain::agents::build_agents_report;
use crate::domain::budget::{DisclosureMode, TokenBudget};
use crate::domain::command::CliOutput;
use crate::domain::config::SiteEntry;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::{WindowMeta, success_out};
use crate::domain::errors::{FailedCommand, api_err, err_out};
use crate::domain::health::evaluate_health;
use crate::domain::moved::compute_moved;
use crate::domain::post::{resolve_post, score_post};
use crate::domain::privacy::{PrivacyFormat, render_privacy_md, render_privacy_ts};
use crate::domain::time::format_utc_day;
use crate::domain::window::SinceWindow;
use crate::ports::ApiPort;

pub fn run_health(site_name: &str, entry: &SiteEntry, api: &dyn ApiPort, now: i64, mut warnings: Vec<String>) -> CliOutput {
    let views = match api.fetch_views(entry, 7) { Ok(v) => v, Err(err) => return api_err(err, FailedCommand::Health) };
    let counts = match api.fetch_counts(entry, 7) { Ok(c) => c, Err(err) => return api_err(err, FailedCommand::Health) };
    let worker_health = match api.fetch_health(entry) { Ok(h) => h, Err(err) => return api_err(err, FailedCommand::Health) };
    let window = WindowMeta { since: views.from.clone(), until: format_utc_day(now), tz: "UTC".into() };
    let canary = worker_health.as_ref().map(|h| &h.canary);
    let limits = worker_health.as_ref().and_then(|h| h.limits.as_ref());
    let (data, code, mut h_warns) = evaluate_health(&views, &counts, canary, limits, now, 24);
    warnings.append(&mut h_warns);
    let next = if code == ExitCode::Limit { vec!["kokumi privacy"] } else { vec!["kokumi moved --since yesterday"] };
    success_out("health", Some(site_name.into()), Some(window), data, None, next, warnings, code)
}

pub fn run_moved(
    site_name: &str,
    entry: &SiteEntry,
    api: &dyn ApiPort,
    since: SinceWindow,
    now: i64,
    all: bool,
    mode: DisclosureMode,
    budget: Option<TokenBudget>,
    mut warnings: Vec<String>,
) -> CliOutput {
    let counts = match api.fetch_counts(entry, since.api_days()) { Ok(c) => c, Err(err) => return api_err(err, FailedCommand::Moved) };
    let mut res = compute_moved(&counts, &since, now, all, mode, budget);
    warnings.append(&mut res.warnings);
    let window = WindowMeta { since: counts.from, until: res.until, tz: "UTC".into() };
    success_out("moved", Some(site_name.into()), Some(window), res.items, res.omitted, vec!["kokumi health", "kokumi describe"], warnings, ExitCode::Ok)
}

pub fn run_post(site_name: &str, entry: &SiteEntry, api: &dyn ApiPort, slug: &str, now: i64, warnings: Vec<String>) -> CliOutput {
    let posts = match api.fetch_posts(entry, None) { Ok(p) => p, Err(err) => return api_err(err, FailedCommand::Other) };
    let post = match resolve_post(&posts.posts, slug) {
        Ok(p) => p,
        Err(msg) => return err_out("unknown_post", msg, "kokumi moved --since 7d", false, ExitCode::BadUsage),
    };
    let counts = match api.fetch_counts(entry, 365) { Ok(c) => c, Err(err) => return api_err(err, FailedCommand::Other) };
    let scorecard = score_post(post, &counts, now);
    let window = WindowMeta { since: counts.from, until: format_utc_day(now), tz: "UTC".into() };
    success_out("post", Some(site_name.into()), Some(window), scorecard, None, vec!["kokumi agents --cited", "kokumi moved --since yesterday"], warnings, ExitCode::Ok)
}

pub fn run_agents(site_name: &str, entry: &SiteEntry, api: &dyn ApiPort, since: SinceWindow, cited: bool, now: i64, warnings: Vec<String>) -> CliOutput {
    let counts = match api.fetch_counts(entry, since.api_days()) { Ok(c) => c, Err(err) => return api_err(err, FailedCommand::Other) };
    let report = build_agents_report(&counts, cited);
    let window = WindowMeta { since: counts.from, until: format_utc_day(now), tz: "UTC".into() };
    success_out("agents", Some(site_name.into()), Some(window), report, None, vec!["kokumi moved --since yesterday", "kokumi health"], warnings, ExitCode::Ok)
}

pub fn run_privacy(site_name: &str, entry: &SiteEntry, api: &dyn ApiPort, table: bool, format: PrivacyFormat, warnings: Vec<String>) -> CliOutput {
    let privacy = match api.fetch_privacy(entry) { Ok(p) => p, Err(err) => return api_err(err, FailedCommand::Other) };
    let (data, next) = match format {
        PrivacyFormat::Ts => return CliOutput { stdout: render_privacy_ts(&privacy.rows), stderr: None, exit_code: ExitCode::Ok },
        PrivacyFormat::Markdown => return CliOutput { stdout: render_privacy_md(&privacy.rows), stderr: None, exit_code: ExitCode::Ok },
        PrivacyFormat::Json if table => (serde_json::to_value(privacy).unwrap_or_default(), vec!["kokumi privacy --table --format ts", "kokumi health"]),
        PrivacyFormat::Json => (serde_json::json!({ "config": privacy.config, "row_count": privacy.rows.len() }), vec!["kokumi privacy --table", "kokumi health"]),
    };
    success_out("privacy", Some(site_name.into()), None, data, None, next, warnings, ExitCode::Ok)
}
