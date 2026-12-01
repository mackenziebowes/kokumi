use crate::domain::command::CliOutput;
use crate::domain::config::resolve_site;
use crate::domain::contract::ExitCode;
use crate::domain::digest::{DigestSchedule, render_digest_plan};
use crate::domain::envelope::success_out;
use crate::domain::errors::{FailedCommand, api_err, config_err};
use crate::domain::onboard::{OnboardStage, OnboardStateFile, advance_stage};
use crate::domain::write_opts::{WriteOptions, resolve_idempotency_key};
use crate::ports::{ApiPort, ConfigPort};

pub fn run_digest_on(config: &dyn ConfigPort, site_req: Option<&str>, schedule: DigestSchedule, opts: WriteOptions, now: i64) -> CliOutput {
    let (cfg, warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, _) = match resolve_site(&cfg, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "digest", now, site);
    let plan = render_digest_plan(site, schedule);
    if !opts.dry_run {
        let mut state = config.load_state(site).unwrap_or_else(|_| OnboardStateFile::new(site, None));
        advance_stage(&mut state, OnboardStage::DigestEnabled, "digest_on");
        let _ = config.save_state(&state);
    }
    let data = serde_json::json!({ "dry_run": opts.dry_run, "idempotency_key": idem, "plan": plan });
    success_out("digest on", Some(site.into()), None, data, None, vec!["kokumi handover"], warnings, ExitCode::Ok)
}

pub fn run_handover(config: &dyn ConfigPort, api: &dyn ApiPort, site_req: Option<&str>, opts: WriteOptions, now: i64) -> CliOutput {
    let (mut cfg, mut warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let site_name = match resolve_site(&cfg, site_req) { Ok((n, _)) => n.to_string(), Err(e) => return config_err(e) };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "handover", now, &site_name);
    let had_write = cfg.sites.get(&site_name).is_some_and(|e| e.write_token.is_some());
    if opts.dry_run {
        let data = serde_json::json!({ "dry_run": true, "idempotency_key": idem, "would_drop_write_token": had_write, "remaining_scope": "read" });
        return success_out("handover", Some(site_name), None, data, None, vec!["kokumi describe --format skill"], warnings, ExitCode::Ok);
    }
    if let Some(entry) = cfg.sites.get_mut(&site_name) {
        entry.drop_write_token();
    }
    if let Err(err) = config.save(&cfg) {
        return config_err(err);
    }
    let entry = &cfg.sites[&site_name];
    let least_priv = match api.probe_write_forbidden(entry) { Ok(ok) => ok, Err(e) => return api_err(e, FailedCommand::Other) };
    let mut state = config.load_state(&site_name).unwrap_or_else(|_| OnboardStateFile::new(&site_name, None));
    if !least_priv {
        warnings.push("Remaining read token was not rejected with 403 on POST /api/v1/goals; ensure your read token is distinct from write/admin tokens in D1 api_tokens.".into());
        let data = serde_json::json!({
            "dry_run": false, "idempotency_key": idem, "dropped_write_token": had_write,
            "remaining_scope": "unknown", "least_privilege_verified": false, "human": true, "stage": state.stage
        });
        return success_out("handover", Some(site_name), None, data, None, vec!["kokumi onboard", "kokumi handover"], warnings, ExitCode::Error);
    }
    advance_stage(&mut state, OnboardStage::HandedOver, "handover");
    let _ = config.save_state(&state);
    let data = serde_json::json!({
        "dry_run": false, "idempotency_key": idem, "dropped_write_token": had_write,
        "remaining_scope": "read", "least_privilege_verified": true, "stage": state.stage
    });
    success_out("handover", Some(site_name), None, data, None, vec!["kokumi describe --format skill", "kokumi health"], warnings, ExitCode::Ok)
}
