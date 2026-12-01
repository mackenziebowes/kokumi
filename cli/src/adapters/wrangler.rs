use std::process::Command;

use crate::ports::DeployPort;

/// Wraps the `wrangler` CLI child process without storing Cloudflare credentials in Kokumi config.
pub struct WranglerDeployAdapter;

impl DeployPort for WranglerDeployAdapter {
    fn check_wrangler_auth(&self) -> Result<bool, String> {
        let out = Command::new("wrangler")
            .arg("whoami")
            .output()
            .map_err(|e| format!("failed to execute wrangler: {e}"))?;
        if !out.status.success() {
            return Ok(false);
        }
        let text = String::from_utf8_lossy(&out.stdout).to_ascii_lowercase();
        Ok(!text.contains("not authenticated") && !text.contains("you are not logged in"))
    }

    fn run_deploy(&self, config_file: Option<&str>) -> Result<String, String> {
        let mut cmd = Command::new("wrangler");
        cmd.arg("deploy");
        if let Some(cfg) = config_file.map(str::trim).filter(|s| !s.is_empty()) {
            cmd.args(["--config", cfg]);
        }
        let out = cmd.output().map_err(|e| format!("wrangler deploy failed to start: {e}"))?;
        let stdout = String::from_utf8_lossy(&out.stdout).trim().to_string();
        let stderr = String::from_utf8_lossy(&out.stderr).trim().to_string();
        if out.status.success() {
            Ok(stdout)
        } else {
            Err(if stderr.is_empty() { stdout } else { stderr })
        }
    }
}
