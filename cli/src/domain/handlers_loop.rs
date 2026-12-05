//! Reading, ladders, markers, and the since verdict. Reads use the read token.
use crate::domain::command::CliOutput;
use crate::domain::config::resolve_site;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::{FailedCommand, api_err, config_err};
use crate::domain::window::SinceWindow;
use crate::ports::{ApiPort, ConfigPort};

fn lookback(since: &SinceWindow) -> u32 {
    match since {
        SinceWindow::Days(d) => (*d).clamp(1, 90),
        SinceWindow::Yesterday => 2,
        SinceWindow::Date(_) => 14,
    }
}

pub fn run_reading(config: &dyn ConfigPort, api: &dyn ApiPort, site_req: Option<&str>, since: SinceWindow, path: Option<&str>) -> CliOutput {
    let (loaded, warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&loaded, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let body = match api.fetch_reading(entry, lookback(&since), path) { Ok(v) => v, Err(e) => return api_err(e, FailedCommand::Other) };
    success_out("reading", Some(site.into()), None, body, None, vec!["kokumi since"], warnings, ExitCode::Ok)
}

pub fn run_ladder(config: &dyn ConfigPort, api: &dyn ApiPort, site_req: Option<&str>, name: &str, since: SinceWindow, grain: &str) -> CliOutput {
    let (loaded, warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&loaded, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let body = match api.fetch_ladder(entry, name, lookback(&since), grain) { Ok(v) => v, Err(e) => return api_err(e, FailedCommand::Other) };
    success_out("ladder", Some(site.into()), None, body, None, vec!["kokumi mark"], warnings, ExitCode::Ok)
}

pub fn run_since(config: &dyn ConfigPort, api: &dyn ApiPort, site_req: Option<&str>, marker: &str, ladder: Option<&str>) -> CliOutput {
    let (loaded, warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&loaded, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let body = match api.fetch_since(entry, marker, ladder) { Ok(v) => v, Err(e) => return api_err(e, FailedCommand::Other) };
    success_out("since", Some(site.into()), None, body, None, vec!["kokumi reading", "kokumi ladder"], warnings, ExitCode::Ok)
}
