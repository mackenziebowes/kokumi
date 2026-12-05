use std::fs;
use std::path::{Path, PathBuf};

use crate::adapters::embedded_worker::{StagedBundle, StagedSchemaFile, has_embedded_worker};
use crate::adapters::wrangler_plan::{apply_d1_schema, fmt_out, run_wrangler};
use crate::domain::onboard_report::LocalPrereqs;
use crate::domain::wrangler_cfg::prepare_staged_config;
use crate::ports::{DeployPlan, DeployPort, DeployRequest};

pub use crate::adapters::wrangler_plan::{CONFIG_CANDIDATES, find_config_in_dir, resolve_plan_in_dir};

/// Wraps the `wrangler` CLI child process without storing Cloudflare credentials in Kokumi config.
pub struct WranglerDeployAdapter;

impl DeployPort for WranglerDeployAdapter {
    fn check_wrangler_auth(&self) -> Result<bool, String> {
        let out = run_wrangler(&["whoami"])?;
        if !out.status.success() { return Ok(false); }
        let text = String::from_utf8_lossy(&out.stdout).to_ascii_lowercase();
        Ok(!text.contains("not authenticated") && !text.contains("you are not logged in"))
    }

    fn run_deploy(&self, config_file: Option<&str>) -> Result<String, String> {
        self.run_deploy_request(&DeployRequest { config_file: config_file.map(Into::into), apply_schema: false })
    }

    fn check_local_prereqs(&self) -> LocalPrereqs {
        let embedded = has_embedded_worker();
        LocalPrereqs {
            has_wrangler_config: CONFIG_CANDIDATES.iter().any(|p| Path::new(p).is_file()),
            has_worker_bundle: embedded || Path::new("build/worker/shim.mjs").is_file(),
            embedded_worker: embedded,
        }
    }

    fn resolve_deploy_plan(&self, config_file: Option<&str>) -> Result<DeployPlan, String> {
        resolve_plan_in_dir(Path::new("."), config_file, has_embedded_worker())
    }

    fn run_deploy_request(&self, req: &DeployRequest) -> Result<String, String> {
        match self.resolve_deploy_plan(req.config_file.as_deref())? {
            DeployPlan::EmbeddedBundle { config_path, database_name } => {
                let raw = fs::read_to_string(&config_path).map_err(|e| format!("failed to read `{config_path}`: {e}"))?;
                let (staged_json, _) = prepare_staged_config(&raw)?;
                let bundle = StagedBundle::create(&staged_json)?;
                let staged_cfg = bundle.dir.join("wrangler.json").to_string_lossy().into_owned();
                let mut logs = Vec::new();
                if req.apply_schema {
                    logs.push(apply_d1_schema(database_name.as_deref(), &bundle.dir.join("schema.sql"), Some(&staged_cfg))?);
                }
                logs.push(fmt_out(run_wrangler(&["deploy", "--config", &staged_cfg])?)?);
                Ok(logs.into_iter().filter(|s| !s.is_empty()).collect::<Vec<_>>().join("\n"))
            }
            DeployPlan::LocalSource { config_path, database_name } => {
                let mut logs = Vec::new();
                if req.apply_schema {
                    let _staged;
                    let schema_path = if Path::new("schema.sql").is_file() {
                        PathBuf::from("schema.sql")
                    } else {
                        _staged = StagedSchemaFile::create()?;
                        _staged.path.clone()
                    };
                    logs.push(apply_d1_schema(database_name.as_deref(), &schema_path, config_path.as_deref())?);
                }
                let mut args = vec!["deploy"];
                if let Some(cfg) = config_path.as_deref() { args.extend(["--config", cfg]); }
                logs.push(fmt_out(run_wrangler(&args)?)?);
                Ok(logs.into_iter().filter(|s| !s.is_empty()).collect::<Vec<_>>().join("\n"))
            }
            DeployPlan::MissingBundle { config_path } => Err(format!(
                "No local `build/worker/shim.mjs` for `{config_path}` and this binary has no embedded Worker bundle. Run `worker-build --release` and rebuild the CLI, or install a release binary."
            )),
        }
    }

    fn d1_execute(&self, sql: &str, local: bool) -> Result<String, String> {
        crate::adapters::d1_exec::d1_execute(sql, local)
    }

    fn write_init_config(&self, path: &str, content: &str) -> Result<(), String> {
        let p = Path::new(path);
        if p.exists() { return Err(format!("refusing to overwrite existing `{path}`")); }
        if let Some(parent) = p.parent().filter(|d| !d.as_os_str().is_empty()) {
            fs::create_dir_all(parent).map_err(|e| format!("failed to create {}: {e}", parent.display()))?;
        }
        fs::write(p, content).map_err(|e| format!("failed to write `{path}`: {e}"))
    }
}
