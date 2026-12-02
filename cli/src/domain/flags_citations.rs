use crate::domain::api_citations::CitationState;
use crate::domain::budget::TokenBudget;
use crate::domain::cmd_types::{CitationsFormat, CliCommand};
use crate::domain::flags::{bad, parse_since, take_budget, take_val};
use crate::domain::window::SinceWindow;

fn take_state(rest: &[String], i: &mut usize, fix: &'static str) -> Result<String, CliCommand> {
    let raw = take_val(rest, i, "--state", fix)?;
    CitationState::parse_str(raw)
        .map(|s| s.as_str().to_string())
        .ok_or_else(|| bad("invalid_state", format!("Unknown citation state `{raw}`."), fix))
}

fn take_format(rest: &[String], i: &mut usize, fix: &'static str) -> Result<CitationsFormat, CliCommand> {
    match take_val(rest, i, "--format", fix)? {
        "json" => Ok(CitationsFormat::Json),
        "md" | "markdown" => Ok(CitationsFormat::Markdown),
        other => Err(bad("invalid_format", format!("Unknown citations format `{other}`."), fix)),
    }
}

pub fn parse_citations(rest: &[String]) -> CliCommand {
    let fix = "kokumi citations --since 14d";
    let (mut site, mut since, mut state, mut meta, mut budget, mut format, mut i) =
        (None, SinceWindow::Days(14), None, false, None::<TokenBudget>, CitationsFormat::Json, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "citations" },
            "--meta" => { meta = true; i += 1; }
            "--site" => match take_val(rest, &mut i, "--site", fix) { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--since" => match take_val(rest, &mut i, "--since", fix).and_then(parse_since) { Ok(w) => since = w, Err(e) => return e },
            "--state" => match take_state(rest, &mut i, fix) { Ok(s) => state = Some(s), Err(e) => return e },
            "--budget" => match take_budget(rest, &mut i, "kokumi citations --budget 2k") { Ok(b) => budget = Some(b), Err(e) => return e },
            "--format" => match take_format(rest, &mut i, fix) { Ok(f) => format = f, Err(e) => return e },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `citations`."), fix),
        }
    }
    CliCommand::Citations { site, since, state, meta, budget, format }
}

pub fn parse_agents(rest: &[String]) -> CliCommand {
    let fix = "kokumi agents --cited --by-page";
    let (mut site, mut since, mut cited, mut by_page, mut state, mut meta, mut budget, mut format, mut i) =
        (None, SinceWindow::Days(7), false, false, None, false, None, CitationsFormat::Json, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "agents" },
            "--cited" => { cited = true; i += 1; }
            "--by-page" => { by_page = true; i += 1; }
            "--meta" => { meta = true; i += 1; }
            "--site" => match take_val(rest, &mut i, "--site", "kokumi agents --site <name>") { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--since" => match take_val(rest, &mut i, "--since", "kokumi agents --since 7d").and_then(parse_since) { Ok(w) => since = w, Err(e) => return e },
            "--state" => match take_state(rest, &mut i, fix) { Ok(s) => state = Some(s), Err(e) => return e },
            "--budget" => match take_budget(rest, &mut i, "kokumi agents --cited --by-page --budget 2k") { Ok(b) => budget = Some(b), Err(e) => return e },
            "--format" => match take_format(rest, &mut i, fix) { Ok(f) => format = f, Err(e) => return e },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `agents`."), "kokumi agents --cited"),
        }
    }
    if by_page && !cited {
        return bad("missing_cited", "Flag `--by-page` requires `--cited`.", fix);
    }
    CliCommand::Agents { site, since, cited, by_page, state, meta, budget, format }
}
