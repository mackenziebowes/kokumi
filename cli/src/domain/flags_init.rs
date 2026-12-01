use crate::domain::cmd_types::{OnboardFormat, TokenInput};
use crate::domain::flags::{bad, take_val};
use crate::domain::flags_onboard::take_write_flag;
use crate::domain::parse::CliCommand;
use crate::domain::write_opts::WriteOptions;

pub fn parse_onboard(rest: &[String]) -> CliCommand {
    let (mut site, mut format, mut i) = (None, OnboardFormat::Json, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "onboard" },
            "--human" => { format = OnboardFormat::Human; i += 1; }
            "--site" => match take_val(rest, &mut i, "--site", "kokumi onboard") {
                Ok(v) => site = Some(v.into()),
                Err(e) => return e,
            },
            "--format" => match take_val(rest, &mut i, "--format", "kokumi onboard --format human") {
                Ok("json") => format = OnboardFormat::Json,
                Ok("human") => format = OnboardFormat::Human,
                Ok(other) => return bad("invalid_format", format!("Unknown onboard format `{other}`."), "kokumi onboard --format human"),
                Err(e) => return e,
            },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `onboard`."), "kokumi onboard"),
        }
    }
    CliCommand::Onboard { site, format }
}

pub fn parse_init(rest: &[String]) -> CliCommand {
    let (mut site, mut url, mut tok, mut wtok, mut opts, mut i) = ("main".to_string(), None, None, None, WriteOptions::default(), 0);
    let fix = "kokumi init --url https://<worker-host> --token-env KOKUMI_READ_TOKEN";
    while i < rest.len() {
        let cur = rest[i].as_str();
        if cur == "-h" || cur == "--help" { return CliCommand::SubcommandHelp { name: "init" }; }
        if let Some(res) = take_write_flag(rest, &mut i, &mut opts, fix) { if let Err(e) = res { return e; } continue; }
        let val = |idx: &mut usize| take_val(rest, idx, cur, fix);
        match cur {
            "--site" => match val(&mut i) { Ok(v) => site = v.into(), Err(e) => return e },
            "--url" => match val(&mut i) { Ok(v) => url = Some(v.into()), Err(e) => return e },
            "--token" => match val(&mut i) { Ok(v) => tok = Some(TokenInput::Literal(v.into())), Err(e) => return e },
            "--token-env" => match val(&mut i) { Ok(v) => tok = Some(TokenInput::EnvVar(v.into())), Err(e) => return e },
            "--write-token" => match val(&mut i) { Ok(v) => wtok = Some(TokenInput::Literal(v.into())), Err(e) => return e },
            "--write-token-env" => match val(&mut i) { Ok(v) => wtok = Some(TokenInput::EnvVar(v.into())), Err(e) => return e },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `init`."), fix),
        }
    }
    match (url, tok) {
        (Some(url), Some(token)) => CliCommand::Init { site, url, token, write_token: wtok, opts },
        _ => bad("missing_args", "Command `init` requires `--url` and `--token` (or `--token-env`).", fix),
    }
}
