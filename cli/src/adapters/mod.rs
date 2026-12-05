pub mod config_fs;
pub mod d1_exec;
pub mod embedded_worker;
pub mod http_curl;
pub mod http_curl_loop;
pub mod http_curl_campaigns;
pub mod http_curl_write;
pub mod http_util;
pub mod wrangler;
pub mod wrangler_plan;

use std::io::{self, Write};
use std::time::{SystemTime, UNIX_EPOCH};

use crate::domain::command::{CliOutput, execute, execute_with_all_ports};
use crate::domain::contract::ExitCode;
use crate::domain::parse::parse_args;
use crate::ports::{ApiPort, ConfigPort, DeployPort, OutputPort};

use self::config_fs::FsConfigAdapter;
use self::http_curl::CurlApiAdapter;
use self::wrangler::WranglerDeployAdapter;

pub struct DefaultDeployStub;
impl DeployPort for DefaultDeployStub {
    fn check_wrangler_auth(&self) -> Result<bool, String> {
        Err("deploy port not configured".into())
    }
    fn run_deploy(&self, _config_file: Option<&str>) -> Result<String, String> {
        Err("deploy port not configured".into())
    }
}

/// Standard stdout/stderr adapter for the Kokumi binary.
pub struct StdioOutput;

impl OutputPort for StdioOutput {
    fn write_stdout(&mut self, text: &str) -> io::Result<()> {
        let mut stdout = io::stdout().lock();
        stdout.write_all(text.as_bytes())?;
        stdout.flush()
    }

    fn write_stderr(&mut self, text: &str) -> io::Result<()> {
        let mut stderr = io::stderr().lock();
        stderr.write_all(text.as_bytes())?;
        stderr.flush()
    }
}

fn emit(result: CliOutput, out: &mut impl OutputPort) -> ExitCode {
    if out.write_stdout(&result.stdout).is_err() {
        return ExitCode::Error;
    }
    if let Some(err) = result.stderr.as_deref()
        && out.write_stderr(err).is_err()
    {
        return ExitCode::Error;
    }
    result.exit_code
}

/// Run pure commands (kept for direct unit tests without ports).
pub fn run_with_args(args: &[String], out: &mut impl OutputPort) -> ExitCode {
    emit(execute(parse_args(args)), out)
}

/// Run any CLI command using explicit config, API, output ports, and timestamp.
pub fn run_with_ports(
    args: &[String],
    config: &dyn ConfigPort,
    api: &dyn ApiPort,
    out: &mut impl OutputPort,
    now_epoch_secs: i64,
) -> ExitCode {
    emit(execute_with_all_ports(parse_args(args), config, api, &DefaultDeployStub, now_epoch_secs), out)
}

/// Run any CLI command including deploy port wiring (used by production CLI and onboarding tests).
pub fn run_with_all_ports(
    args: &[String],
    config: &dyn ConfigPort,
    api: &dyn ApiPort,
    deploy: &dyn DeployPort,
    out: &mut impl OutputPort,
    now_epoch_secs: i64,
) -> ExitCode {
    emit(execute_with_all_ports(parse_args(args), config, api, deploy, now_epoch_secs), out)
}

/// Production entrypoint wiring `FsConfigAdapter`, `CurlApiAdapter`, `WranglerDeployAdapter`, and `StdioOutput`.
pub fn run_cli(args: &[String]) -> ExitCode {
    let config = FsConfigAdapter::from_env();
    let api = CurlApiAdapter;
    let deploy = WranglerDeployAdapter;
    let mut out = StdioOutput;
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    run_with_all_ports(args, &config, &api, &deploy, &mut out, now)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[derive(Default)]
    struct MemoryOutput {
        stdout: String,
        stderr: String,
    }

    impl OutputPort for MemoryOutput {
        fn write_stdout(&mut self, text: &str) -> io::Result<()> {
            self.stdout.push_str(text);
            Ok(())
        }

        fn write_stderr(&mut self, text: &str) -> io::Result<()> {
            self.stderr.push_str(text);
            Ok(())
        }
    }

    #[test]
    fn routes_invalid_command_json_to_stdout_and_hint_to_stderr() {
        let mut out = MemoryOutput::default();
        let args = vec!["unknown".to_string()];
        let code = run_with_args(&args, &mut out);
        assert_eq!(code, ExitCode::BadUsage);
        let json: serde_json::Value = serde_json::from_str(&out.stdout).unwrap();
        assert_eq!(json["error"], "unknown_command");
        assert!(out.stderr.contains("kokumi describe"));
    }
}
