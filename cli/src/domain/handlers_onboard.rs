use std::fs;

use crate::domain::command::CliOutput;
use crate::domain::config::resolve_site;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::{FailedCommand, api_err, config_err, err_out};
use crate::domain::goals::{GoalKind, validate_goal};
use crate::domain::import::{ImportSource, chunk_rows, parse_export};
use crate::domain::onboard::{OnboardStage, OnboardStateFile, advance_stage};
use crate::domain::write_opts::{WriteOptions, resolve_idempotency_key};
use crate::ports::{ApiPort, ConfigPort};

pub fn run_import(
    config: &dyn ConfigPort,
    api: &dyn ApiPort,
    site_req: Option<&str>,
    source: ImportSource,
    file: &str,
    opts: WriteOptions,
    now: i64,
) -> CliOutput {
    let (cfg, warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&cfg, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "import", now, source.name());
    let raw = match fs::read_to_string(file) {
        Ok(r) => r,
        Err(e) => return err_out("import_read_failed", format!("Could not read `{file}`: {e}"), "kokumi import umami --file <path>", false, ExitCode::BadUsage),
    };
    let rows = match parse_export(source, &raw) {
        Ok(r) => r,
        Err(msg) => return err_out("import_schema_error", msg, "cat SCHEMA-UPDATE.md", false, ExitCode::BadUsage),
    };
    let chunks = chunk_rows(&rows);
    if opts.dry_run {
        let data = serde_json::json!({
            "dry_run": true, "idempotency_key": idem, "source": source.name(),
            "total_rows": rows.len(), "batches": chunks.len()
        });
        return success_out("import", Some(site.into()), None, data, None, vec!["kokumi goal add"], warnings, ExitCode::Ok);
    }
    let mut imported = 0usize;
    for (idx, chunk) in chunks.iter().enumerate() {
        let batch_key = format!("{idem}-{idx}");
        if let Err(e) = api.post_import(entry, source, chunk, &batch_key) {
            return api_err(e, FailedCommand::Other);
        }
        imported += chunk.len();
    }
    let mut state = config.load_state(site).unwrap_or_else(|_| OnboardStateFile::new(site, None));
    advance_stage(&mut state, OnboardStage::Imported, "import");
    let _ = config.save_state(&state);
    let data = serde_json::json!({
        "dry_run": false, "idempotency_key": idem, "source": source.name(),
        "imported_rows": imported, "batches": chunks.len(), "stage": state.stage
    });
    success_out("import", Some(site.into()), None, data, None, vec!["kokumi goal add", "kokumi digest on"], warnings, ExitCode::Ok)
}

pub fn run_goal_add(
    config: &dyn ConfigPort,
    api: &dyn ApiPort,
    site_req: Option<&str>,
    name: &str,
    kind: GoalKind,
    target: &str,
    opts: WriteOptions,
    now: i64,
) -> CliOutput {
    let (cfg, warnings) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&cfg, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "goal", now, name);
    let goal = match validate_goal(name, kind, target) {
        Ok(g) => g,
        Err(msg) => return err_out("invalid_goal", msg.to_string(), "kokumi goal add signup --kind page_reached --target /thanks", false, ExitCode::BadUsage),
    };
    if opts.dry_run {
        let data = serde_json::json!({ "dry_run": true, "idempotency_key": idem, "goal": goal });
        return success_out("goal add", Some(site.into()), None, data, None, vec!["kokumi digest on"], warnings, ExitCode::Ok);
    }
    let worker_resp = match api.post_goal(entry, &goal, &idem) { Ok(r) => r, Err(e) => return api_err(e, FailedCommand::Other) };
    let mut state = config.load_state(site).unwrap_or_else(|_| OnboardStateFile::new(site, None));
    advance_stage(&mut state, OnboardStage::GoalsAdded, "goal_add");
    let _ = config.save_state(&state);
    let data = serde_json::json!({ "dry_run": false, "idempotency_key": idem, "goal": goal, "worker": worker_resp, "stage": state.stage });
    success_out("goal add", Some(site.into()), None, data, None, vec!["kokumi digest on", "kokumi handover"], warnings, ExitCode::Ok)
}
