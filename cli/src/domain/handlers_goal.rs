use crate::domain::command::CliOutput;
use crate::domain::config::resolve_site;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::{FailedCommand, api_err, config_err, err_out};
use crate::domain::goals::{GoalKind, validate_goal};
use crate::domain::ladder::outbound_steps;
use crate::domain::onboard::{OnboardStage, OnboardStateFile, advance_stage};
use crate::domain::write_opts::{WriteOptions, resolve_idempotency_key};
use crate::ports::{ApiPort, ConfigPort, DeployPort};

pub fn run_goal_add(
    config: &dyn ConfigPort,
    api: &dyn ApiPort,
    deploy: &dyn DeployPort,
    site_req: Option<&str>,
    name: &str,
    kind: GoalKind,
    target: Option<&str>,
    steps: &[String],
    opts: WriteOptions,
    local: bool,
    now: i64,
) -> CliOutput {
    if kind == GoalKind::Ladder || kind == GoalKind::Outbound || !steps.is_empty() {
        let steps_owned;
        let raw: &[String] = if kind == GoalKind::Outbound {
            steps_owned = outbound_steps(target.unwrap_or(""));
            &steps_owned
        } else { steps };
        return crate::domain::handlers_mark::run_ladder_add(config, api, deploy, site_req, name, raw, opts, local, now);
    }
    let target = match target {
        Some(t) => t,
        None => return err_out("missing_args", "`goal add` needs `--target`.", "kokumi goal add signup --target /thanks", false, ExitCode::BadUsage),
    };
    let mut extra = if opts.dry_run { vec![] } else {
        match crate::domain::handlers_token::ensure_config(config, deploy, site_req, local, now) {
            Ok(w) => w,
            Err(msg) => return err_out("token_mint_failed", msg, "kokumi token add --scope config --label owner", true, ExitCode::Error),
        }
    };
    let (cfg, mut warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    warnings.append(&mut extra);
    let (site, entry) = match resolve_site(&cfg, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "goal", now, name);
    let goal = match validate_goal(name, kind, target) {
        Ok(g) => g,
        Err(msg) => return err_out("invalid_goal", msg.to_string(), "kokumi goal add signup --target /thanks", false, ExitCode::BadUsage),
    };
    if opts.dry_run {
        let data = serde_json::json!({ "dry_run": true, "idempotency_key": idem, "goal": goal });
        return success_out("goal add", Some(site.into()), None, data, None, vec!["kokumi ladder"], warnings, ExitCode::Ok);
    }
    let worker_resp = match api.post_goal(entry, &goal, &idem) { Ok(r) => r, Err(e) => return api_err(e, FailedCommand::Other) };
    let mut state = config.load_state(site).unwrap_or_else(|_| OnboardStateFile::new(site, None));
    advance_stage(&mut state, OnboardStage::GoalsAdded, "goal_add");
    let _ = config.save_state(&state);
    let data = serde_json::json!({ "dry_run": false, "idempotency_key": idem, "goal": goal, "worker": worker_resp, "stage": state.stage });
    success_out("goal add", Some(site.into()), None, data, None, vec!["kokumi handover"], warnings, ExitCode::Ok)
}
