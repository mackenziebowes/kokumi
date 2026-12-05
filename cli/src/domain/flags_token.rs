use crate::domain::cmd_types::CliCommand;
use crate::domain::flags::{bad, take_val};
use crate::domain::flags_onboard::take_write_flag;
use crate::domain::write_opts::WriteOptions;

pub fn parse_token(rest: &[String]) -> CliCommand {
    let fix = "kokumi token add --scope read --label owner";
    let Some(sub) = rest.first().map(String::as_str) else { return bad("missing_subcommand", "Expected `kokumi token add|list|revoke`.", fix); };
    if matches!(sub, "-h" | "--help") { return CliCommand::SubcommandHelp { name: "token add" }; }
    match sub {
        "add" => parse_add(&rest[1..]),
        "list" => parse_list(&rest[1..]),
        "revoke" => parse_revoke(&rest[1..]),
        other => bad("unknown_subcommand", format!("Unknown `token` subcommand `{other}`."), fix),
    }
}

fn parse_add(rest: &[String]) -> CliCommand {
    let fix = "kokumi token add --scope config --label owner --expires 30d";
    let (mut site, mut scope, mut label, mut expires, mut local, mut opts, mut i) = (None, None, None, None, false, WriteOptions::default(), 0);
    while i < rest.len() {
        if rest[i] == "-h" || rest[i] == "--help" { return CliCommand::SubcommandHelp { name: "token add" }; }
        if let Some(res) = take_write_flag(rest, &mut i, &mut opts, fix) { if let Err(e) = res { return e; } continue; }
        match rest[i].as_str() {
            "--site" => match take_val(rest, &mut i, "--site", fix) { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--scope" => match take_val(rest, &mut i, "--scope", fix) { Ok(v) => scope = Some(v.into()), Err(e) => return e },
            "--label" => match take_val(rest, &mut i, "--label", fix) { Ok(v) => label = Some(v.into()), Err(e) => return e },
            "--expires" => match take_val(rest, &mut i, "--expires", fix) { Ok(v) => expires = Some(v.into()), Err(e) => return e },
            "--local" => { local = true; i += 1; },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `token add`."), fix),
        }
    }
    match (scope, label) {
        (Some(scope), Some(label)) => CliCommand::TokenAdd { site, scope, label, expires, opts, local },
        _ => bad("missing_args", "Command `token add` requires `--scope` and `--label`.", fix),
    }
}

fn parse_list(rest: &[String]) -> CliCommand {
    let mut local = false;
    let mut i = 0;
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "token list" },
            "--local" => { local = true; i += 1; },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `token list`."), "kokumi token list"),
        }
    }
    CliCommand::TokenList { local }
}

fn parse_revoke(rest: &[String]) -> CliCommand {
    let fix = "kokumi token revoke <id>";
    let (mut id, mut local, mut opts, mut i) = (None, false, WriteOptions::default(), 0);
    while i < rest.len() {
        if rest[i] == "-h" || rest[i] == "--help" { return CliCommand::SubcommandHelp { name: "token revoke" }; }
        if let Some(res) = take_write_flag(rest, &mut i, &mut opts, fix) { if let Err(e) = res { return e; } continue; }
        match rest[i].as_str() {
            "--local" => { local = true; i += 1; },
            arg if arg.starts_with('-') => return bad("unknown_flag", format!("Unknown flag `{arg}` for `token revoke`."), fix),
            val if id.is_none() => { id = Some(val.into()); i += 1; }
            extra => return bad("unexpected_args", format!("Unexpected argument `{extra}`."), fix),
        }
    }
    match id {
        Some(id) => CliCommand::TokenRevoke { id, opts, local },
        None => bad("missing_args", "Command `token revoke` requires `<id>`.", fix),
    }
}
