use std::io::ErrorKind;
use std::path::Path;
use std::process::{Command, Output};

use crate::domain::onboard_report::LocalPrereqs;
use crate::ports::DeployPort;

/// Wraps the `wrangler` CLI child process without storing Cloudflare credentials in Kokumi config.
pub struct WranglerDeployAdapter;

fn run_wrangler(args: &[&str]) -> Result<Output, String> {
    match Command::new("wrangler").args(args).output() {
        Ok(out) => Ok(out),
        Err(e) if e.kind() == ErrorKind::NotFound => Command::new("bunx")
            .arg("wrangler")
            .args(args)
            .output()
            .map_err(|be| {
                if be.kind() == ErrorKind::NotFound {
                    "wrangler_not_found: neither `wrangler` nor `bunx` was found on PATH".into()
                } else {
                    format!("failed to execute bunx wrangler: {be}")
                }
            }),
        Err(e) => Err(format!("failed to execute wrangler: {e}")),
    }
}

impl DeployPort for WranglerDeployAdapter {
    fn check_wrangler_auth(&self) -> Result<bool, String> {
        let out = run_wrangler(&["whoami"])?;
        if !out.status.success() {
            return Ok(false);
        }
        let text = String::from_utf8_lossy(&out.stdout).to_ascii_lowercase();
        Ok(!text.contains("not authenticated") && !text.contains("you are not logged in"))
    }

    fn run_deploy(&self, config_file: Option<&str>) -> Result<String, String> {
        let mut args = vec!["deploy"];
        if let Some(cfg) = config_file.map(str::trim).filter(|s| !s.is_empty()) {
            args.push("--config");
            args.push(cfg);
        }
        let out = run_wrangler(&args)?;
        let stdout = String::from_utf8_lossy(&out.stdout).trim().to_string();
        let stderr = String::from_utf8_lossy(&out.stderr).trim().to_string();
        if out.status.success() {
            Ok(stdout)
        } else {
            Err(if stderr.is_empty() { stdout } else { stderr })
        }
    }

    fn check_local_prereqs(&self) -> LocalPrereqs {
        LocalPrereqs {
            has_wrangler_config: Path::new("wrangler.jsonc").exists() || Path::new("wrangler.toml").exists(),
            has_worker_bundle: Path::new("build/worker/shim.mjs").exists(),
        }
    }
}
