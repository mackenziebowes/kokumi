use crate::domain::command::CliOutput;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::err_out;
use crate::domain::wrangler_cfg::render_init_config;
use crate::ports::{DeployPlan, DeployPort};

pub fn run_init_config(
    deploy: &dyn DeployPort,
    site: String,
    cfg_file: Option<&str>,
    idem: String,
    dry_run: bool,
    warns: Vec<String>,
) -> CliOutput {
    let path = cfg_file.unwrap_or("kokumi/wrangler.jsonc");
    let content = render_init_config(&site);
    if dry_run {
        let d = serde_json::json!({"dry_run": true, "idempotency_key": idem, "path": path, "content": content});
        return success_out("deploy", Some(site), None, d, None, vec!["kokumi deploy --init-config"], warns, ExitCode::Ok);
    }
    match deploy.write_init_config(path, &content) {
        Ok(()) => {
            let d = serde_json::json!({
                "dry_run": false, "idempotency_key": idem, "status": "config_created", "path": path,
                "next_hint": "Run `bunx wrangler d1 create <db>`, paste database_id into kokumi/wrangler.jsonc, then run `kokumi deploy --apply-schema`."
            });
            success_out("deploy", Some(site), None, d, None, vec!["kokumi deploy --apply-schema"], warns, ExitCode::Ok)
        }
        Err(msg) => err_out("init_config_failed", msg, "kokumi deploy --config <path> --init-config", false, ExitCode::Error),
    }
}

pub fn dry_run_deploy(
    deploy: &dyn DeployPort,
    site: String,
    cfg_file: Option<&str>,
    apply_schema: bool,
    idem: String,
    next: Vec<&'static str>,
    warns: Vec<String>,
) -> CliOutput {
    let plan = match deploy.resolve_deploy_plan(cfg_file) {
        Ok(p) => p,
        Err(msg) => return err_out("deploy_plan_failed", msg, "kokumi deploy --init-config", false, ExitCode::BadUsage),
    };
    let (mode, resolved_cfg, db_name) = match plan {
        DeployPlan::EmbeddedBundle { config_path, database_name } => ("embedded_bundle", Some(config_path), database_name),
        DeployPlan::LocalSource { config_path, database_name } => ("local_source", config_path, database_name),
        DeployPlan::MissingBundle { config_path } => ("missing_bundle", Some(config_path), None),
    };
    let mut cmds = vec!["wrangler whoami".to_string()];
    if apply_schema {
        let db = db_name.as_deref().unwrap_or("<database_name>");
        cmds.push(format!("wrangler d1 execute {db} --remote --yes --file schema.sql"));
    }
    let deploy_cmd = match resolved_cfg.as_deref() {
        Some(c) => format!("wrangler deploy --config {c}"),
        None => "wrangler deploy".into(),
    };
    cmds.push(deploy_cmd);
    let d = serde_json::json!({"dry_run": true, "idempotency_key": idem, "mode": mode, "commands": cmds, "config": resolved_cfg, "apply_schema": apply_schema});
    success_out("deploy", Some(site), None, d, None, next, warns, ExitCode::Ok)
}
