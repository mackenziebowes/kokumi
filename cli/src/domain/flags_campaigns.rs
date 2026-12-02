use crate::domain::cmd_types::{CitationsFormat, CliCommand};
use crate::domain::flags::{bad, parse_since, take_budget, take_val};
use crate::domain::window::SinceWindow;

pub fn take_fmt(rest: &[String], i: &mut usize, fix: &'static str) -> Result<CitationsFormat, CliCommand> {
    match take_val(rest, i, "--format", fix)? {
        "json" => Ok(CitationsFormat::Json),
        "md" | "markdown" => Ok(CitationsFormat::Markdown),
        other => Err(bad("invalid_format", format!("Unknown format `{other}`."), fix)),
    }
}

pub fn parse_campaigns(rest: &[String]) -> CliCommand {
    let fix = "kokumi campaigns --since 14d";
    let (mut site, mut since, mut channel, mut campaign, mut budget, mut format, mut i) =
        (None, SinceWindow::Days(14), None, None, None, CitationsFormat::Json, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "campaigns" },
            "--site" => match take_val(rest, &mut i, "--site", fix) { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--since" => match take_val(rest, &mut i, "--since", fix).and_then(parse_since) { Ok(w) => since = w, Err(e) => return e },
            "--channel" => match take_val(rest, &mut i, "--channel", fix) { Ok(v) => channel = Some(v.into()), Err(e) => return e },
            "--campaign" => match take_val(rest, &mut i, "--campaign", fix) { Ok(v) => campaign = Some(v.into()), Err(e) => return e },
            "--budget" => match take_budget(rest, &mut i, "kokumi campaigns --budget 2k") { Ok(b) => budget = Some(b), Err(e) => return e },
            "--format" => match take_fmt(rest, &mut i, fix) { Ok(f) => format = f, Err(e) => return e },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `campaigns`."), fix),
        }
    }
    CliCommand::Campaigns { site, since, channel, campaign, budget, format }
}
