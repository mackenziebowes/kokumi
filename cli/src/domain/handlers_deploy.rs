use crate::domain::command::CliOutput;
use crate::domain::config::{ConfigError, resolve_site};
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::{config_err, err_out};
use crate::domain::onboard::{OnboardStage, OnboardStateFile, advance_stage};
use crate::domain::write_opts::{WriteOptions, resolve_idempotency_key};
use crate::ports::{ConfigPort, DeployPort};

fn human_deploy(idem: String, action: &str, site: &str, warns: Vec<String>) -> CliOutput {
    let d = serde_json::json!({"dry_run": false, "idempotency_key": idem, "status": "needs_human", "human": true, "action": action});
    success_out("deploy", Some(site.into()), None, d, None, vec!["kokumi deploy"], warns, ExitCode::Ok)
}

fn deploy_target(config: &dyn ConfigPort, site_req: Option<&str>) -> Result<(String, bool, Vec<String>), CliOutput> {
    match config.load() {
        Ok((cfg, w)) => resolve_site(&cfg, site_req).map(|(s, _)| (s.into(), true, w)).map_err(config_err),
        Err(ConfigError::NotFound { .. }) => Ok((site_req.unwrap_or("main").into(), false, vec![])),
        Err(e) => Err(config_err(e)),
    }
}

pub fn run_deploy(config: &dyn ConfigPort, deploy: &dyn DeployPort, site_req: Option<&str>, cfg_file: Option<&str>, opts: WriteOptions, now: i64) -> CliOutput {
    let (site, configured, warns) = match deploy_target(config, site_req) { Ok(v) => v, Err(e) => return e };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "deploy", now, &site);
    let next = if configured { vec!["kokumi snippet"] } else { vec!["kokumi init", "kokumi onboard"] };
    if opts.dry_run {
        let d = serde_json::json!({"dry_run": true, "idempotency_key": idem, "commands": ["wrangler whoami", "wrangler deploy"], "config": cfg_file});
        return success_out("deploy", Some(site), None, d, None, next, warns, ExitCode::Ok);
    }
    match deploy.check_wrangler_auth() {
        Ok(true) => {}
        Ok(false) => return human_deploy(idem, "Run `bunx wrangler login` once in your terminal, then re-run `kokumi deploy`.", &site, warns),
        Err(m) if m.contains("wrangler_not_found") => return human_deploy(idem, "Install wrangler (`bun add -g wrangler`), run `bunx wrangler login`, then re-run `kokumi deploy`.", &site, warns),
        Err(m) => return err_out("wrangler_error", m, "kokumi describe --format onboarding-skill", false, ExitCode::Error),
    }
    match deploy.run_deploy(cfg_file) {
        Ok(out) => {
            let mut st = config.load_state(&site).unwrap_or_else(|_| OnboardStateFile::new(&site, None));
            advance_stage(&mut st, OnboardStage::Deployed, "deploy");
            let _ = config.save_state(&st);
            let mut d = serde_json::json!({"dry_run": false, "idempotency_key": idem, "status": "deployed", "stage": st.stage, "output": out});
            if !configured {
                d["next_hint"] = serde_json::json!("Save your deployed URL: `kokumi init --url https://<worker-host> --token-env KOKUMI_READ_TOKEN`.");
            }
            success_out("deploy", Some(site), None, d, None, next, warns, ExitCode::Ok)
        }
        Err(msg) => err_out("deploy_failed", msg, "kokumi deploy --dry-run", false, ExitCode::Error),
    }
}
