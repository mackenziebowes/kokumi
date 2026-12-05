use crate::domain::cmd_types::CliCommand;
use crate::domain::flags::{bad, parse_since, take_val};
use crate::domain::window::SinceWindow;

pub fn parse_reading(rest: &[String]) -> CliCommand {
    let fix = "kokumi reading --since 14d";
    let (mut site, mut since, mut path, mut i) = (None, SinceWindow::Days(14), None, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "reading" },
            "--site" => match take_val(rest, &mut i, "--site", fix) { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--path" => match take_val(rest, &mut i, "--path", fix) { Ok(v) => path = Some(v.into()), Err(e) => return e },
            "--since" => match take_val(rest, &mut i, "--since", fix) { Ok(v) => match parse_since(v) { Ok(w) => since = w, Err(e) => return e }, Err(e) => return e },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `reading`."), fix),
        }
    }
    CliCommand::Reading { site, since, path }
}

pub fn parse_ladder(rest: &[String]) -> CliCommand {
    let fix = "kokumi ladder <name> --since 14d --grain day";
    let (mut site, mut name, mut since, mut grain, mut i) = (None, None, SinceWindow::Days(14), "day".to_string(), 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "ladder" },
            "--site" => match take_val(rest, &mut i, "--site", fix) { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--since" => match take_val(rest, &mut i, "--since", fix) { Ok(v) => match parse_since(v) { Ok(w) => since = w, Err(e) => return e }, Err(e) => return e },
            "--grain" => match take_val(rest, &mut i, "--grain", fix) {
                Ok(v) if v == "hour" || v == "day" => grain = v.into(),
                Ok(v) => return bad("invalid_grain", format!("Grain `{v}` must be hour or day."), fix),
                Err(e) => return e,
            },
            arg if arg.starts_with('-') => return bad("unknown_flag", format!("Unknown flag `{arg}` for `ladder`."), fix),
            val if name.is_none() => { name = Some(val.into()); i += 1; }
            extra => return bad("unexpected_args", format!("Unexpected argument `{extra}`."), fix),
        }
    }
    match name {
        Some(name) => CliCommand::LadderReport { site, name, since, grain },
        None => bad("missing_args", "Command `ladder` requires `<name>`.", fix),
    }
}

pub fn parse_since_cmd(rest: &[String]) -> CliCommand {
    let fix = "kokumi since <marker> --ladder hire";
    let (mut site, mut marker, mut ladder, mut i) = (None, None, None, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "since" },
            "--site" => match take_val(rest, &mut i, "--site", fix) { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--ladder" => match take_val(rest, &mut i, "--ladder", fix) { Ok(v) => ladder = Some(v.into()), Err(e) => return e },
            arg if arg.starts_with('-') => return bad("unknown_flag", format!("Unknown flag `{arg}` for `since`."), fix),
            val if marker.is_none() => { marker = Some(val.into()); i += 1; }
            extra => return bad("unexpected_args", format!("Unexpected argument `{extra}`."), fix),
        }
    }
    match marker {
        Some(marker) => CliCommand::SinceReport { site, marker, ladder },
        None => bad("missing_args", "Command `since` requires `<marker>`.", fix),
    }
}

