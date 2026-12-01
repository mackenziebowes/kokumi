use crate::domain::command::CliOutput;
use crate::domain::config::{CliConfig, SecretToken, SiteEntry, resolve_site};
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::{config_err, err_out};
use crate::domain::onboard::{OnboardStage, OnboardStateFile, advance_stage};
use crate::domain::write_opts::{WriteOptions, resolve_idempotency_key};
use crate::ports::{ConfigPort, DeployPort};

pub fn run_init(
    config: &dyn ConfigPort,
    site: String,
    url: String,
    token: String,
    write_token: Option<String>,
    opts: WriteOptions,
    now: i64,
) -> CliOutput {
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "init", now, &site);
    let has_write = write_token.as_deref().is_some_and(|w| !w.trim().is_empty());
    if opts.dry_run {
        let data = serde_json::json!({
            "dry_run": true, "idempotency_key": idem, "site": site, "url": url,
            "has_write_token": has_write, "stage": "initialized"
        });
        return success_out("init", Some(site), None, data, None, vec!["kokumi deploy", "kokumi snippet"], vec![], ExitCode::Ok);
    }
    let (mut cfg, warnings) = config.load().unwrap_or_else(|_| (CliConfig::default(), vec![]));
    let entry = SiteEntry { url: url.clone(), token: SecretToken::new(token), write_token: write_token.map(SecretToken::new) };
    cfg.sites.insert(site.clone(), entry);
    if cfg.default_site.is_none() || cfg.sites.len() == 1 {
        cfg.default_site = Some(site.clone());
    }
    if let Err(err) = config.save(&cfg) {
        return config_err(err);
    }
    let mut state = config.load_state(&site).unwrap_or_else(|_| OnboardStateFile::new(&site, Some(url.clone())));
    state.domain = Some(url.clone());
    advance_stage(&mut state, OnboardStage::Initialized, "init");
    let _ = config.save_state(&state);
    let data = serde_json::json!({
        "dry_run": false, "idempotency_key": idem, "site": site, "url": url,
        "has_write_token": has_write, "stage": state.stage
    });
    success_out("init", Some(site), None, data, None, vec!["kokumi deploy", "kokumi snippet"], warnings, ExitCode::Ok)
}

pub fn run_deploy(
    config: &dyn ConfigPort,
    deploy: &dyn DeployPort,
    site_req: Option<&str>,
    config_file: Option<&str>,
    opts: WriteOptions,
    now: i64,
) -> CliOutput {
    let (cfg, warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, _) = match resolve_site(&cfg, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "deploy", now, site);
    if opts.dry_run {
        let data = serde_json::json!({
            "dry_run": true, "idempotency_key": idem, "commands": ["wrangler whoami", "wrangler deploy"], "config": config_file
        });
        return success_out("deploy", Some(site.into()), None, data, None, vec!["kokumi snippet"], warnings, ExitCode::Ok);
    }
    match deploy.check_wrangler_auth() {
        Ok(true) => {}
        Ok(false) => {
            let data = serde_json::json!({
                "dry_run": false, "idempotency_key": idem, "status": "needs_human", "human": true,
                "action": "Run `npx wrangler login` once in your terminal, then re-run `kokumi deploy`."
            });
            return success_out("deploy", Some(site.into()), None, data, None, vec!["kokumi deploy"], warnings, ExitCode::Ok);
        }
        Err(msg) => return err_out("wrangler_error", msg, "kokumi describe --format onboarding-skill", false, ExitCode::Error),
    }
    match deploy.run_deploy(config_file) {
        Ok(out) => {
            let mut state = config.load_state(site).unwrap_or_else(|_| OnboardStateFile::new(site, None));
            advance_stage(&mut state, OnboardStage::Deployed, "deploy");
            let _ = config.save_state(&state);
            let data = serde_json::json!({ "dry_run": false, "idempotency_key": idem, "status": "deployed", "stage": state.stage, "output": out });
            success_out("deploy", Some(site.into()), None, data, None, vec!["kokumi snippet"], warnings, ExitCode::Ok)
        }
        Err(msg) => err_out("deploy_failed", msg, "kokumi deploy --dry-run", false, ExitCode::Error),
    }
}
