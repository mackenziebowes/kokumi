use crate::domain::budget::TokenBudget;
use crate::domain::citations_md::render_citations_md;
use crate::domain::citations_report::sanitize_report;
use crate::domain::cmd_types::CitationsFormat;
use crate::domain::command::CliOutput;
use crate::domain::config::SiteEntry;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::{WindowMeta, success_out};
use crate::domain::errors::{FailedCommand, api_err};
use crate::domain::time::{days_between, format_utc_day};
use crate::domain::window::SinceWindow;
use crate::ports::ApiPort;

fn citations_days(since: &SinceWindow, now: i64) -> u32 {
    match since {
        SinceWindow::Yesterday => 2,
        SinceWindow::Days(d) => (*d).clamp(1, 90),
        SinceWindow::Date(d) => {
            let today = format_utc_day(now);
            let span = days_between(d, &today).len() as u32;
            span.clamp(1, 90)
        }
    }
}

pub fn run_citations(
    command: &'static str,
    site_name: &str,
    entry: &SiteEntry,
    api: &dyn ApiPort,
    since: SinceWindow,
    state: Option<String>,
    meta: bool,
    budget: Option<TokenBudget>,
    format: CitationsFormat,
    now: i64,
    warnings: Vec<String>,
) -> CliOutput {
    let days = citations_days(&since, now);
    let ask_meta = meta || format == CitationsFormat::Markdown;
    let res = match api.fetch_citations(entry, days, state.as_deref(), ask_meta) {
        Ok(r) => r,
        Err(err) => return api_err(err, FailedCommand::Other),
    };
    if format == CitationsFormat::Markdown {
        return CliOutput { stdout: render_citations_md(&res), stderr: None, exit_code: ExitCode::Ok };
    }
    let window = WindowMeta { since: res.from.clone(), until: res.to.clone(), tz: "UTC".into() };
    let (data, omitted) = sanitize_report(res, &since, budget);
    let next = if omitted.is_some() {
        vec!["kokumi citations --state zero-click-absorption", "kokumi health"]
    } else {
        vec!["kokumi citations --format markdown", "kokumi health"]
    };
    success_out(command, Some(site_name.into()), Some(window), data, omitted, next, warnings, ExitCode::Ok)
}
