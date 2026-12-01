use crate::domain::flags::{bad, take_val};
use crate::domain::flags_onboard::take_write_flag;
use crate::domain::import::ImportSource;
use crate::domain::parse::CliCommand;
use crate::domain::write_opts::WriteOptions;

pub fn parse_verify(rest: &[String]) -> CliCommand {
    let (mut site, mut path, mut opts, mut i) = (None, None, WriteOptions::default(), 0);
    while i < rest.len() {
        if rest[i] == "-h" || rest[i] == "--help" { return CliCommand::SubcommandHelp { name: "verify" }; }
        if let Some(res) = take_write_flag(rest, &mut i, &mut opts, "kokumi verify") { if let Err(e) = res { return e; } continue; }
        match rest[i].as_str() {
            "--site" => match take_val(rest, &mut i, "--site", "kokumi verify --site <name>") { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--path" => match take_val(rest, &mut i, "--path", "kokumi verify --path /__kokumi_verify") { Ok(v) => path = Some(v.into()), Err(e) => return e },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `verify`."), "kokumi verify"),
        }
    }
    CliCommand::Verify { site, path, opts }
}

pub fn parse_import(rest: &[String]) -> CliCommand {
    let (mut site, mut source, mut file, mut opts, mut i) = (None, None, None, WriteOptions::default(), 0);
    let fix = "kokumi import umami --file <path>";
    while i < rest.len() {
        if rest[i] == "-h" || rest[i] == "--help" { return CliCommand::SubcommandHelp { name: "import" }; }
        if let Some(res) = take_write_flag(rest, &mut i, &mut opts, fix) { if let Err(e) = res { return e; } continue; }
        match rest[i].as_str() {
            "--site" => match take_val(rest, &mut i, "--site", fix) { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--file" => match take_val(rest, &mut i, "--file", fix) { Ok(v) => file = Some(v.into()), Err(e) => return e },
            arg if arg.starts_with('-') => return bad("unknown_flag", format!("Unknown flag `{arg}` for `import`."), fix),
            val if source.is_none() => match ImportSource::parse(val) {
                Some(s) => { source = Some(s); i += 1; }
                None => return bad("invalid_source", format!("Unknown import source `{val}`."), fix),
            },
            extra => return bad("unexpected_args", format!("Unexpected argument `{extra}`."), fix),
        }
    }
    match (source, file) {
        (Some(source), Some(file)) => CliCommand::Import { site, source, file, opts },
        _ => bad("missing_args", "Command `import` requires `<umami|plausible>` and `--file <path>`.", fix),
    }
}
