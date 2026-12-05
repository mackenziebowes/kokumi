//! Mark, marker list, and ladder writes.
use crate::domain::command::CliOutput;
use crate::domain::config::resolve_site;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::{FailedCommand, api_err, config_err, err_out};
use crate::domain::ladder::steps_body;
use crate::domain::write_opts::{WriteOptions, resolve_idempotency_key};
use crate::ports::{ApiPort, ConfigPort, DeployPort};

pub fn run_mark(config: &dyn ConfigPort, api: &dyn ApiPort, deploy: &dyn DeployPort, site_req: Option<&str>, note: &str, path: Option<&str>, opts: WriteOptions, local: bool, now: i64) -> CliOutput {
    let mut extra = match prime(config, deploy, site_req, local, now, opts.dry_run) { Ok(w) => w, Err(e) => return e };
    let (loaded, mut warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    warnings.append(&mut extra);
    let (site, entry) = match resolve_site(&loaded, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "mark", now, note);
    let body = serde_json::json!({"note": note, "path": path.unwrap_or(""), "at": now.saturating_mul(1000)});
    if opts.dry_run {
        return success_out("mark", Some(site.into()), None, serde_json::json!({"dry_run": true, "marker": body, "idempotency_key": idem}), None, vec!["kokumi since"], warnings, ExitCode::Ok);
    }
    let worker = match api.post_marker(entry, &body, &idem) { Ok(v) => v, Err(e) => return api_err(e, FailedCommand::Other) };
    success_out("mark", Some(site.into()), None, serde_json::json!({"idempotency_key": idem, "worker": worker}), None, vec!["kokumi since", "kokumi mark list"], warnings, ExitCode::Ok)
}

pub fn run_mark_list(config: &dyn ConfigPort, api: &dyn ApiPort, site_req: Option<&str>) -> CliOutput {
    let (loaded, warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&loaded, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let body = match api.fetch_markers(entry) { Ok(v) => v, Err(e) => return api_err(e, FailedCommand::Other) };
    success_out("mark list", Some(site.into()), None, body, None, vec!["kokumi since"], warnings, ExitCode::Ok)
}

pub fn run_ladder_add(config: &dyn ConfigPort, api: &dyn ApiPort, deploy: &dyn DeployPort, site_req: Option<&str>, name: &str, steps: &[String], opts: WriteOptions, local: bool, now: i64) -> CliOutput {
    let body = match steps_body(name, steps) { Ok(v) => v, Err(msg) => return err_out("invalid_ladder", msg, "kokumi goal add hire --kind ladder --step arrived=page:/offers", false, ExitCode::BadUsage) };
    let mut extra = match prime(config, deploy, site_req, local, now, opts.dry_run) { Ok(w) => w, Err(e) => return e };
    let (loaded, mut warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    warnings.append(&mut extra);
    let (site, entry) = match resolve_site(&loaded, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "ladder", now, name);
    if opts.dry_run {
        return success_out("goal add", Some(site.into()), None, serde_json::json!({"dry_run": true, "idempotency_key": idem, "ladder": body}), None, vec!["kokumi ladder"], warnings, ExitCode::Ok);
    }
    let worker = match api.post_ladder(entry, &body, &idem) { Ok(v) => v, Err(e) => return api_err(e, FailedCommand::Other) };
    success_out("goal add", Some(site.into()), None, serde_json::json!({"dry_run": false, "idempotency_key": idem, "ladder": body, "worker": worker}), None, vec!["kokumi ladder"], warnings, ExitCode::Ok)
}

fn prime(config: &dyn ConfigPort, deploy: &dyn DeployPort, site_req: Option<&str>, local: bool, now: i64, dry: bool) -> Result<Vec<String>, CliOutput> {
    if dry { return Ok(vec![]); }
    crate::domain::handlers_token::ensure_config(config, deploy, site_req, local, now).map_err(|msg| err_out("token_mint_failed", msg, "kokumi token add --scope config --label owner", true, ExitCode::Error))
}
