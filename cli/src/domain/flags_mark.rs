use crate::domain::cmd_types::CliCommand;
use crate::domain::flags::{bad, take_val};
use crate::domain::flags_onboard::take_write_flag;
use crate::domain::write_opts::WriteOptions;

pub fn parse_mark(rest: &[String]) -> CliCommand {
    let fix = "kokumi mark \"<note>\" --path /offers";
    if rest.first().map(String::as_str) == Some("list") { return parse_mark_list(&rest[1..]); }
    if rest.first().map(String::as_str).is_some_and(|s| s == "-h" || s == "--help") { return CliCommand::SubcommandHelp { name: "mark" }; }
    let (mut site, mut note, mut path, mut local, mut opts, mut i) = (None, None, None, false, WriteOptions::default(), 0);
    while i < rest.len() {
        if rest[i] == "-h" || rest[i] == "--help" { return CliCommand::SubcommandHelp { name: "mark" }; }
        if let Some(res) = take_write_flag(rest, &mut i, &mut opts, fix) { if let Err(e) = res { return e; } continue; }
        match rest[i].as_str() {
            "--site" => match take_val(rest, &mut i, "--site", fix) { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--path" => match take_val(rest, &mut i, "--path", fix) { Ok(v) => path = Some(v.into()), Err(e) => return e },
            "--local" => { local = true; i += 1; },
            arg if arg.starts_with('-') => return bad("unknown_flag", format!("Unknown flag `{arg}` for `mark`."), fix),
            val if note.is_none() => { note = Some(val.into()); i += 1; }
            extra => return bad("unexpected_args", format!("Unexpected argument `{extra}`."), fix),
        }
    }
    match note {
        Some(note) => CliCommand::Mark { site, note, path, opts, local },
        None => bad("missing_args", "Command `mark` requires a note, or `mark list`.", fix),
    }
}

fn parse_mark_list(rest: &[String]) -> CliCommand {
    let (mut site, mut i) = (None, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "mark list" },
            "--site" => match take_val(rest, &mut i, "--site", "kokumi mark list") { Ok(v) => site = Some(v.into()), Err(e) => return e },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `mark list`."), "kokumi mark list"),
        }
    }
    CliCommand::MarkList { site }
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
