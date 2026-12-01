use crate::domain::budget::{TokenBudget, parse_budget};
use crate::domain::parse::CliCommand;
use crate::domain::window::SinceWindow;

pub fn bad(code: &'static str, message: impl Into<String>, fix: &'static str) -> CliCommand {
    CliCommand::Invalid { code, message: message.into(), fix }
}

pub fn take_val<'a>(rest: &'a [String], i: &mut usize, flag: &str, fix: &'static str) -> Result<&'a str, CliCommand> {
    let Some(v) = rest.get(*i + 1) else {
        return Err(bad("missing_flag_value", format!("Flag `{flag}` requires a value."), fix));
    };
    *i += 2;
    Ok(v.as_str())
}

pub fn parse_since(raw: &str) -> Result<SinceWindow, CliCommand> {
    if raw == "yesterday" { return Ok(SinceWindow::Yesterday); }
    if let Some(d) = raw.strip_suffix('d').and_then(|s| s.parse::<u32>().ok())
        && d >= 1
    {
        return Ok(SinceWindow::Days(d));
    }
    if raw.len() == 10 && raw.as_bytes()[4] == b'-' && raw.as_bytes()[7] == b'-' {
        return Ok(SinceWindow::Date(raw.to_string()));
    }
    Err(bad("invalid_since", format!("Invalid `--since` value `{raw}`."), "kokumi moved --since yesterday"))
}

pub fn take_budget(rest: &[String], i: &mut usize, fix: &'static str) -> Result<TokenBudget, CliCommand> {
    let raw = take_val(rest, i, "--budget", fix)?;
    parse_budget(raw).ok_or_else(|| bad("invalid_budget", format!("Invalid `--budget` value `{raw}` (use e.g. 2k or 500)."), fix))
}
