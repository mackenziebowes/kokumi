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
    prod_host: Option<&str>,
    opts: WriteOptions,
    now: i64,
) -> CliOutput {
    let (cfg, warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&cfg, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "snippet", now, site);
    let plan = render_snippet(platform, &entry.url, cloudflare_proxied, prod_host);
    if !opts.dry_run {
        let mut state = config.load_state(site).unwrap_or_else(|_| OnboardStateFile::new(site, Some(entry.url.clone())));
        advance_stage(&mut state, OnboardStage::SnippetPrinted, "snippet");
        let _ = config.save_state(&state);
    }
    let data = serde_json::json!({ "dry_run": opts.dry_run, "idempotency_key": idem, "human": true, "snippet": plan });
    success_out("snippet", Some(site.into()), None, data, None, vec!["kokumi verify"], warnings, ExitCode::Ok)
}

pub fn run_verify(config: &dyn ConfigPort, api: &dyn ApiPort, site_req: Option<&str>, path: Option<&str>, opts: WriteOptions, now: i64) -> CliOutput {
    let (cfg, warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&cfg, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "verify", now, site);
    let probe_path = path.map(String::from).unwrap_or_else(|| format!("/__kokumi_verify_{now}"));
    if opts.dry_run {
        let data = serde_json::json!({ "dry_run": true, "idempotency_key": idem, "planned": ["POST /api/hit", "GET /api/v1/views?days=1"], "path": probe_path });
        return success_out("verify", Some(site.into()), None, data, None, vec!["kokumi goal add"], warnings, ExitCode::Ok);
    }
    let view_id = format!("verify-{now}");
    if let Err(e) = api.send_synthetic_hit(entry, &view_id, &probe_path) {
        return api_err(e, FailedCommand::Verify);
    }
    let views = match api.fetch_views(entry, 1) { Ok(v) => v, Err(e) => return api_err(e, FailedCommand::Verify) };
    let matched = views.views.iter().any(|v| v.path.as_deref() == Some(probe_path.as_str()));
    if !matched {
        let data = serde_json::json!({
            "dry_run": false,
            "idempotency_key": idem,
            "verified": false,
            "matched_path": probe_path,
            "views_observed": views.views.len(),
            "human": true,
            "diagnosis": "POST /api/hit succeeded, but GET /api/v1/views?days=1 did not return the synthetic path. Verify schema.sql was applied to remote D1 and your Worker D1 binding matches."
        });
        return success_out("verify", Some(site.into()), None, data, None, vec!["kokumi verify", "kokumi onboard"], warnings, ExitCode::Error);
    }
    let mut state = config.load_state(site).unwrap_or_else(|_| OnboardStateFile::new(site, None));
    advance_stage(&mut state, OnboardStage::Verified, "verify");
    let _ = config.save_state(&state);
    let data = serde_json::json!({ "dry_run": false, "idempotency_key": idem, "verified": true, "matched_path": probe_path, "views_observed": views.views.len(), "stage": state.stage });
    success_out("verify", Some(site.into()), None, data, None, vec!["kokumi goal add", "kokumi handover"], warnings, ExitCode::Ok)
}
