use crate::domain::flags::{bad, parse_since, take_val};
use crate::domain::parse::{CliCommand, DescribeFormat};
use crate::domain::privacy::PrivacyFormat;
use crate::domain::window::SinceWindow;

pub fn parse_describe(rest: &[String]) -> CliCommand {
    let (mut format, mut i) = (DescribeFormat::Json, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "describe" },
            "--skill" => { format = DescribeFormat::ReadSkill; i += 1; }
            "--onboarding-skill" => { format = DescribeFormat::OnboardingSkill; i += 1; }
            "--format" => match take_val(rest, &mut i, "--format", "kokumi describe --format json") {
                Ok("json") => format = DescribeFormat::Json,
                Ok("skill") => format = DescribeFormat::ReadSkill,
                Ok("onboarding-skill") => format = DescribeFormat::OnboardingSkill,
                Ok(other) => return bad("invalid_format", format!("Unknown format `{other}`."), "kokumi describe --format skill"),
                Err(e) => return e,
            },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `describe`."), "kokumi describe"),
        }
    }
    CliCommand::Describe { format }
}

pub fn parse_health(rest: &[String]) -> CliCommand {
    let (mut site, mut i) = (None, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "health" },
            "--site" => match take_val(rest, &mut i, "--site", "kokumi health --site <name>") { Ok(v) => site = Some(v.into()), Err(e) => return e },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `health`."), "kokumi health"),
        }
    }
    CliCommand::Health { site }
}

pub fn parse_privacy(rest: &[String]) -> CliCommand {
    let (mut site, mut table, mut format, mut i) = (None, false, PrivacyFormat::Json, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "privacy" },
            "--table" => { table = true; i += 1; }
            "--site" => match take_val(rest, &mut i, "--site", "kokumi privacy --table --site <name>") {
                Ok(v) => site = Some(v.into()),
                Err(e) => return e,
            },
            "--format" => match take_val(rest, &mut i, "--format", "kokumi privacy --table --format json") {
                Ok("json") => format = PrivacyFormat::Json,
                Ok("ts") => format = PrivacyFormat::Ts,
                Ok("md") | Ok("markdown") => format = PrivacyFormat::Markdown,
                Ok(other) => return bad("invalid_format", format!("Unknown privacy format `{other}`."), "kokumi privacy --table --format ts"),
                Err(e) => return e,
            },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `privacy`."), "kokumi privacy --table"),
        }
    }
    CliCommand::Privacy { site, table, format }
}

pub fn parse_post(rest: &[String]) -> CliCommand {
    let (mut site, mut slug, mut i) = (None, None, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "post" },
            "--site" => match take_val(rest, &mut i, "--site", "kokumi post <slug> --site <name>") { Ok(v) => site = Some(v.into()), Err(e) => return e },
            arg if arg.starts_with('-') => return bad("unknown_flag", format!("Unknown flag `{arg}` for `post`."), "kokumi post <slug>"),
            val if slug.is_none() => { slug = Some(val.into()); i += 1; }
            extra => return bad("unexpected_args", format!("Unexpected argument `{extra}`."), "kokumi post <slug>"),
        }
    }
    match slug {
        Some(slug) => CliCommand::Post { site, slug },
        None => bad("missing_slug", "Command `post` requires `<slug>`.", "kokumi post <slug>"),
    }
}

pub fn parse_agents(rest: &[String]) -> CliCommand {
    let (mut site, mut since, mut cited, mut i) = (None, SinceWindow::Days(7), false, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "agents" },
            "--cited" => { cited = true; i += 1; }
            "--site" => match take_val(rest, &mut i, "--site", "kokumi agents --site <name>") {
                Ok(v) => site = Some(v.into()),
                Err(e) => return e,
            },
            "--since" => match take_val(rest, &mut i, "--since", "kokumi agents --since 7d") {
                Ok(v) => match parse_since(v) { Ok(w) => since = w, Err(e) => return e },
                Err(e) => return e,
            },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `agents`."), "kokumi agents --cited"),
        }
    }
    CliCommand::Agents { site, since, cited }
}
