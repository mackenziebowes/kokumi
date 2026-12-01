use crate::domain::digest::DigestSchedule;
use crate::domain::flags::{bad, take_val};
use crate::domain::flags_onboard::take_write_flag;
use crate::domain::goals::{GoalKind, parse_goal_kind};
use crate::domain::parse::CliCommand;
use crate::domain::write_opts::WriteOptions;

pub fn parse_goal(rest: &[String]) -> CliCommand {
    let fix = "kokumi goal add <name> --kind page_reached --target /thanks";
    let Some(sub) = rest.first().map(String::as_str) else { return bad("missing_subcommand", "Expected `kokumi goal add ...`.", fix); };
    if matches!(sub, "-h" | "--help") { return CliCommand::SubcommandHelp { name: "goal add" }; }
    if sub != "add" { return bad("unknown_subcommand", format!("Unknown `goal` subcommand `{sub}`."), fix); }
    let (mut site, mut name, mut kind, mut target, mut opts, mut i) = (None, None, GoalKind::PageReached, None, WriteOptions::default(), 1);
    while i < rest.len() {
        if rest[i] == "-h" || rest[i] == "--help" { return CliCommand::SubcommandHelp { name: "goal add" }; }
        if let Some(res) = take_write_flag(rest, &mut i, &mut opts, fix) { if let Err(e) = res { return e; } continue; }
        match rest[i].as_str() {
            "--site" => match take_val(rest, &mut i, "--site", fix) { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--kind" => match take_val(rest, &mut i, "--kind", fix) {
                Ok(v) => match parse_goal_kind(v) { Some(k) => kind = k, None => return bad("invalid_kind", format!("Unknown goal kind `{v}`."), fix) },
                Err(e) => return e,
            },
            "--target" => match take_val(rest, &mut i, "--target", fix) { Ok(v) => target = Some(v.into()), Err(e) => return e },
            arg if arg.starts_with('-') => return bad("unknown_flag", format!("Unknown flag `{arg}` for `goal add`."), fix),
            val if name.is_none() => { name = Some(val.into()); i += 1; }
            extra => return bad("unexpected_args", format!("Unexpected argument `{extra}`."), fix),
        }
    }
    match (name, target) {
        (Some(name), Some(target)) => CliCommand::GoalAdd { site, name, kind, target, opts },
        _ => bad("missing_args", "Command `goal add` requires `<name>` and `--target <val>`.", fix),
    }
}

pub fn parse_digest(rest: &[String]) -> CliCommand {
    let Some(sub) = rest.first().map(String::as_str) else { return bad("missing_subcommand", "Expected `kokumi digest on`.", "kokumi digest on"); };
    if matches!(sub, "-h" | "--help") { return CliCommand::SubcommandHelp { name: "digest on" }; }
    if sub != "on" { return bad("unknown_subcommand", format!("Unknown `digest` subcommand `{sub}`."), "kokumi digest on"); }
    let (mut site, mut schedule, mut opts, mut i) = (None, DigestSchedule::Daily, WriteOptions::default(), 1);
    while i < rest.len() {
        if rest[i] == "-h" || rest[i] == "--help" { return CliCommand::SubcommandHelp { name: "digest on" }; }
        if let Some(res) = take_write_flag(rest, &mut i, &mut opts, "kokumi digest on") { if let Err(e) = res { return e; } continue; }
        match rest[i].as_str() {
            "--site" => match take_val(rest, &mut i, "--site", "kokumi digest on --site <name>") { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--schedule" => match take_val(rest, &mut i, "--schedule", "kokumi digest on --schedule daily") {
                Ok(v) => match DigestSchedule::parse(v) { Some(s) => schedule = s, None => return bad("invalid_schedule", format!("Unknown schedule `{v}`."), "kokumi digest on --schedule daily") },
                Err(e) => return e,
            },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `digest on`."), "kokumi digest on"),
        }
    }
    CliCommand::DigestOn { site, schedule, opts }
}

pub fn parse_handover(rest: &[String]) -> CliCommand {
    let (mut site, mut opts, mut i) = (None, WriteOptions::default(), 0);
    while i < rest.len() {
        if rest[i] == "-h" || rest[i] == "--help" { return CliCommand::SubcommandHelp { name: "handover" }; }
        if let Some(res) = take_write_flag(rest, &mut i, &mut opts, "kokumi handover") { if let Err(e) = res { return e; } continue; }
        match rest[i].as_str() {
            "--site" => match take_val(rest, &mut i, "--site", "kokumi handover --site <name>") { Ok(v) => site = Some(v.into()), Err(e) => return e },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `handover`."), "kokumi handover"),
        }
    }
    CliCommand::Handover { site, opts }
}
