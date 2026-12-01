use crate::domain::command::CliOutput;
use crate::domain::config::resolve_site;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::{FailedCommand, api_err, config_err};
use crate::domain::onboard::{OnboardStage, OnboardStateFile, advance_stage};
use crate::domain::snippet::{Platform, render_snippet};
use crate::domain::write_opts::{WriteOptions, resolve_idempotency_key};
use crate::ports::{ApiPort, ConfigPort};

pub fn run_snippet(
    config: &dyn ConfigPort,
    site_req: Option<&str>,
    platform: Platform,
    cloudflare_proxied: bool,
    opts: WriteOptions,
    now: i64,
) -> CliOutput {
    let (cfg, warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&cfg, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "snippet", now, site);
    let plan = render_snippet(platform, &entry.url, cloudflare_proxied);
    if !opts.dry_run {
        let mut state = config.load_state(site).unwrap_or_else(|_| OnboardStateFile::new(site, Some(entry.url.clone())));
        advance_stage(&mut state, OnboardStage::SnippetPrinted, "snippet");
        let _ = config.save_state(&state);
    }
    let data = serde_json::json!({ "dry_run": opts.dry_run, "idempotency_key": idem, "human": true, "snippet": plan });
    success_out("snippet", Some(site.into()), None, data, None, vec!["kokumi verify"], warnings, ExitCode::Ok)
}

pub fn run_verify(config: &dyn ConfigPort, api: &dyn ApiPort, site_req: Option<&str>, path: &str, opts: WriteOptions, now: i64) -> CliOutput {
    let (cfg, warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&cfg, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "verify", now, site);
    if opts.dry_run {
        let data = serde_json::json!({ "dry_run": true, "idempotency_key": idem, "planned": ["POST /api/hit", "GET /api/v1/views?days=1"], "path": path });
        return success_out("verify", Some(site.into()), None, data, None, vec!["kokumi goal add"], warnings, ExitCode::Ok);
    }
    let view_id = format!("verify-{now}");
    if let Err(e) = api.send_synthetic_hit(entry, &view_id, path) {
        return api_err(e, FailedCommand::Other);
    }
    let views = match api.fetch_views(entry, 1) { Ok(v) => v, Err(e) => return api_err(e, FailedCommand::Other) };
    let mut state = config.load_state(site).unwrap_or_else(|_| OnboardStateFile::new(site, None));
    advance_stage(&mut state, OnboardStage::Verified, "verify");
    let _ = config.save_state(&state);
    let data = serde_json::json!({ "dry_run": false, "idempotency_key": idem, "verified": true, "views_observed": views.views.len(), "stage": state.stage });
    success_out("verify", Some(site.into()), None, data, None, vec!["kokumi goal add", "kokumi handover"], warnings, ExitCode::Ok)
}
