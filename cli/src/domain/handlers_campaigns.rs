use crate::domain::budget::TokenBudget;
use crate::domain::campaigns::sanitize_campaigns_report;
use crate::domain::campaigns_md::render_campaigns_md;
use crate::domain::cmd_types::CitationsFormat;
use crate::domain::command::CliOutput;
use crate::domain::config::resolve_site;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::{WindowMeta, success_out};
use crate::domain::errors::{FailedCommand, api_err, config_err};
use crate::domain::time::{days_between, format_utc_day};
use crate::domain::window::SinceWindow;
use crate::ports::{ApiPort, ConfigPort};

fn campaigns_days(since: &SinceWindow, now: i64) -> u32 {
    match since {
        SinceWindow::Yesterday => 2,
        SinceWindow::Days(d) => (*d).clamp(1, 90),
        SinceWindow::Date(d) => (days_between(d, &format_utc_day(now)).len() as u32).clamp(1, 90),
    }
}

pub fn run_campaigns(
    cfg: &dyn ConfigPort,
    api: &dyn ApiPort,
    site_req: Option<&str>,
    since: SinceWindow,
    channel: Option<String>,
    campaign: Option<String>,
    budget: Option<TokenBudget>,
    format: CitationsFormat,
    now: i64,
) -> CliOutput {
    let (loaded, warns) = match cfg.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&loaded, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let days = campaigns_days(&since, now);
    let res = match api.fetch_campaigns(entry, days, channel.as_deref(), campaign.as_deref()) {
        Ok(r) => r,
        Err(e) => return api_err(e, FailedCommand::Other),
    };
    if format == CitationsFormat::Markdown {
        return CliOutput { stdout: render_campaigns_md(&res), stderr: None, exit_code: ExitCode::Ok };
    }
    let window = WindowMeta { since: res.from.clone(), until: res.to.clone(), tz: "UTC".into() };
    let (data, omitted) = sanitize_campaigns_report(res, &since, budget);
    let next = if omitted.is_some() {
        vec!["kokumi campaigns --channel <ch>", "kokumi link list"]
    } else {
        vec!["kokumi campaigns --format markdown", "kokumi link list"]
    };
    success_out("campaigns", Some(site.into()), Some(window), data, omitted, next, warns, ExitCode::Ok)
}
