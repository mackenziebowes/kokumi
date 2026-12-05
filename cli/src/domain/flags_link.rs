use crate::domain::cmd_types::{CitationsFormat, CliCommand};
use crate::domain::flags::{bad, take_val};
use crate::domain::flags_campaigns::take_fmt;
use crate::domain::flags_onboard::take_write_flag;
use crate::domain::write_opts::WriteOptions;

pub fn parse_link(rest: &[String]) -> CliCommand {
    let fix = "kokumi link list";
    let Some(sub) = rest.first().map(String::as_str) else {
        return bad("missing_subcommand", "Expected `kokumi link add|list|archive`.", fix);
    };
    if matches!(sub, "-h" | "--help") {
        return CliCommand::SubcommandHelp { name: "link list" };
    }
    match sub {
        "add" => parse_link_add(&rest[1..]),
        "list" => parse_link_list(&rest[1..]),
        "archive" => parse_link_archive(&rest[1..]),
        other => bad("unknown_subcommand", format!("Unknown `link` subcommand `{other}`."), fix),
    }
}

fn parse_link_add(rest: &[String]) -> CliCommand {
    let fix = "kokumi link add <channel>/<slug> --target /path";
    let (mut site, mut link, mut target, mut local, mut opts) = (None, None, None, false, WriteOptions::default());
    let (mut src, mut med, mut cmp, mut cnt, mut trm, mut i) = (None, None, None, None, None, 0);
    while i < rest.len() {
        if matches!(rest[i].as_str(), "-h" | "--help") { return CliCommand::SubcommandHelp { name: "link add" }; }
        if let Some(res) = take_write_flag(rest, &mut i, &mut opts, fix) { if let Err(e) = res { return e; } continue; }
        match rest[i].as_str() {
            "--site" => match take_val(rest, &mut i, "--site", fix) { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--target" => match take_val(rest, &mut i, "--target", fix) { Ok(v) => target = Some(v.into()), Err(e) => return e },
            "--local" => { local = true; i += 1; },
            f @ ("--utm-source" | "--utm-medium" | "--utm-campaign" | "--utm-content" | "--utm-term") => {
                let v = match take_val(rest, &mut i, f, fix) { Ok(v) => Some(v.into()), Err(e) => return e };
                match f {
                    "--utm-source" => src = v,
                    "--utm-medium" => med = v,
                    "--utm-campaign" => cmp = v,
                    "--utm-content" => cnt = v,
                    _ => trm = v,
                }
            }
            arg if arg.starts_with('-') => return bad("unknown_flag", format!("Unknown flag `{arg}` for `link add`."), fix),
            val if link.is_none() => { link = Some(val.into()); i += 1; }
            extra => return bad("unexpected_args", format!("Unexpected argument `{extra}`."), fix),
        }
    }
    match (link, target) {
        (Some(link), Some(target)) => CliCommand::LinkAdd { site, link, target, utm_source: src, utm_medium: med, utm_campaign: cmp, utm_content: cnt, utm_term: trm, opts, local },
        _ => bad("missing_args", "Command `link add` requires `<channel>/<slug>` and `--target <path>`.", fix),
    }
}

fn parse_link_list(rest: &[String]) -> CliCommand {
    let fix = "kokumi link list";
    let (mut site, mut channel, mut format, mut i) = (None, None, CitationsFormat::Json, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "link list" },
            "--site" => match take_val(rest, &mut i, "--site", fix) { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--channel" => match take_val(rest, &mut i, "--channel", fix) { Ok(v) => channel = Some(v.into()), Err(e) => return e },
            "--format" => match take_fmt(rest, &mut i, fix) { Ok(f) => format = f, Err(e) => return e },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `link list`."), fix),
        }
    }
    CliCommand::LinkList { site, channel, format }
}

fn parse_link_archive(rest: &[String]) -> CliCommand {
    let fix = "kokumi link archive <channel>/<slug>";
    let (mut site, mut link, mut opts, mut i) = (None, None, WriteOptions::default(), 0);
    while i < rest.len() {
        if matches!(rest[i].as_str(), "-h" | "--help") { return CliCommand::SubcommandHelp { name: "link archive" }; }
        if let Some(res) = take_write_flag(rest, &mut i, &mut opts, fix) { if let Err(e) = res { return e; } continue; }
        match rest[i].as_str() {
            "--site" => match take_val(rest, &mut i, "--site", fix) { Ok(v) => site = Some(v.into()), Err(e) => return e },
            arg if arg.starts_with('-') => return bad("unknown_flag", format!("Unknown flag `{arg}` for `link archive`."), fix),
            val if link.is_none() => { link = Some(val.into()); i += 1; }
            extra => return bad("unexpected_args", format!("Unexpected argument `{extra}`."), fix),
        }
    }
    match link {
        Some(link) => CliCommand::LinkArchive { site, link, opts },
        None => bad("missing_args", "Command `link archive` requires `<channel>/<slug>`.", fix),
    }
}
