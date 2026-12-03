use crate::domain::flags::{bad, take_val};
use crate::domain::parse::CliCommand;
use crate::domain::snippet::Platform;
use crate::domain::write_opts::WriteOptions;

pub(crate) fn take_write_flag(rest: &[String], i: &mut usize, opts: &mut WriteOptions, fix: &'static str) -> Option<Result<(), CliCommand>> {
    match rest[*i].as_str() {
        "--dry-run" => { opts.dry_run = true; *i += 1; Some(Ok(())) }
        "--idempotency-key" => Some(take_val(rest, i, "--idempotency-key", fix).map(|v| { opts.idempotency_key = Some(v.into()); })),
        _ => None,
    }
}

pub fn parse_deploy(rest: &[String]) -> CliCommand {
    let (mut site, mut config_file, mut apply_schema, mut init_config, mut opts, mut i) =
        (None, None, false, false, WriteOptions::default(), 0);
    while i < rest.len() {
        if rest[i] == "-h" || rest[i] == "--help" { return CliCommand::SubcommandHelp { name: "deploy" }; }
        if let Some(res) = take_write_flag(rest, &mut i, &mut opts, "kokumi deploy") { if let Err(e) = res { return e; } continue; }
        match rest[i].as_str() {
            "--site" => match take_val(rest, &mut i, "--site", "kokumi deploy --site <name>") { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--config" => match take_val(rest, &mut i, "--config", "kokumi deploy --config kokumi/wrangler.jsonc") { Ok(v) => config_file = Some(v.into()), Err(e) => return e },
            "--apply-schema" => { apply_schema = true; i += 1; }
            "--init-config" => { init_config = true; i += 1; }
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `deploy`."), "kokumi deploy"),
        }
    }
    CliCommand::Deploy { site, config_file, apply_schema, init_config, opts }
}

pub fn parse_snippet(rest: &[String]) -> CliCommand {
    let (mut site, mut platform, mut cf, mut prod_host, mut opts, mut i) = (None, Platform::Html, true, None, WriteOptions::default(), 0);
    let fix = "kokumi snippet --platform html";
    while i < rest.len() {
        if rest[i] == "-h" || rest[i] == "--help" { return CliCommand::SubcommandHelp { name: "snippet" }; }
        if let Some(res) = take_write_flag(rest, &mut i, &mut opts, fix) { if let Err(e) = res { return e; } continue; }
        match rest[i].as_str() {
            "--site" => match take_val(rest, &mut i, "--site", fix) { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--platform" => match take_val(rest, &mut i, "--platform", fix) {
                Ok(v) => match Platform::parse(v) { Some(p) => platform = p, None => return bad("invalid_platform", format!("Unknown platform `{v}`."), fix) },
                Err(e) => return e,
            },
            "--prod-host" => match take_val(rest, &mut i, "--prod-host", fix) { Ok(v) => prod_host = Some(v.into()), Err(e) => return e },
            "--external" => { cf = false; i += 1; }
            "--cloudflare" => { cf = true; i += 1; }
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `snippet`."), fix),
        }
    }
    CliCommand::Snippet { site, platform, cloudflare_proxied: cf, prod_host, opts }
}
