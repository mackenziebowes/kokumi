use std::fs;
use std::io::ErrorKind;
use std::path::{Path, PathBuf};
use std::process::{Command, Output};

use crate::domain::wrangler_cfg::{extract_d1_database_name, extract_main_path, parse_jsonc};
use crate::ports::DeployPlan;

pub const CONFIG_CANDIDATES: &[&str] = &[
    "kokumi/wrangler.jsonc",
    "kokumi/wrangler.toml",
    "wrangler.jsonc",
    "wrangler.toml",
];

pub(crate) fn run_wrangler(args: &[&str]) -> Result<Output, String> {
    match Command::new("wrangler").args(args).output() {
        Ok(out) => Ok(out),
        Err(e) if e.kind() == ErrorKind::NotFound => Command::new("bunx").arg("wrangler").args(args).output().map_err(|be| {
            if be.kind() == ErrorKind::NotFound {
                "wrangler_not_found: neither `wrangler` nor `bunx` was found on PATH".into()
            } else {
                format!("failed to execute bunx wrangler: {be}")
            }
        }),
        Err(e) => Err(format!("failed to execute wrangler: {e}")),
    }
}

pub(crate) fn fmt_out(out: Output) -> Result<String, String> {
    let stdout = String::from_utf8_lossy(&out.stdout).trim().to_string();
    let stderr = String::from_utf8_lossy(&out.stderr).trim().to_string();
    if out.status.success() { Ok(stdout) } else { Err(if stderr.is_empty() { stdout } else { stderr }) }
}

pub(crate) fn apply_d1_schema(db: Option<&str>, schema_path: &Path, config_path: Option<&str>) -> Result<String, String> {
    let db_name = db.ok_or_else(|| "cannot run `--apply-schema`: missing `d1_databases[0].database_name` in wrangler config".to_string())?;
    let schema_str = schema_path.to_string_lossy();
    let mut args = vec!["d1", "execute", db_name, "--remote", "--yes", "--file", &schema_str];
    if let Some(cfg) = config_path { args.extend(["--config", cfg]); }
    fmt_out(run_wrangler(&args)?)
}

pub fn find_config_in_dir(base: &Path, explicit: Option<&str>) -> Result<PathBuf, String> {
    if let Some(cfg) = explicit.map(str::trim).filter(|s| !s.is_empty()) {
        let p = base.join(cfg);
        return if p.is_file() { Ok(p) } else { Err(format!("wrangler config `{cfg}` was not found")) };
    }
    CONFIG_CANDIDATES
        .iter()
        .map(|rel| base.join(rel))
        .find(|p| p.is_file())
        .ok_or_else(|| "no wrangler config found (checked kokumi/wrangler.jsonc, wrangler.jsonc); run `kokumi deploy --init-config`".into())
}

pub fn resolve_plan_in_dir(base: &Path, explicit: Option<&str>, embedded_avail: bool) -> Result<DeployPlan, String> {
    let path = find_config_in_dir(base, explicit)?;
    let path_str = path.strip_prefix(base).unwrap_or(&path).to_string_lossy().into_owned();
    if path.extension().and_then(|e| e.to_str()) == Some("toml") {
        return if base.join("build/worker/shim.mjs").is_file() {
            Ok(DeployPlan::LocalSource { config_path: Some(path_str), database_name: None })
        } else {
            Err("embedded Worker deploys require JSON/JSONC (e.g. `kokumi/wrangler.jsonc`); TOML is only supported with a local `build/worker/shim.mjs`".into())
        };
    }
    let raw = fs::read_to_string(&path).map_err(|e| format!("failed to read `{path_str}`: {e}"))?;
    let val = parse_jsonc(&raw)?;
    let database_name = extract_d1_database_name(&val);
    let main_exists = extract_main_path(&val).is_some_and(|m| path.parent().unwrap_or(base).join(m).is_file());
    if main_exists {
        Ok(DeployPlan::LocalSource { config_path: Some(path_str), database_name })
    } else if embedded_avail {
        Ok(DeployPlan::EmbeddedBundle { config_path: path_str, database_name })
    } else {
        Ok(DeployPlan::MissingBundle { config_path: path_str })
    }
}
