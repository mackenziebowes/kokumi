use crate::domain::api::ApiError;
use crate::domain::command::CliOutput;
use crate::domain::config::ConfigError;
use crate::domain::contract::{ErrorEnvelope, ExitCode, SCHEMA_VERSION};

/// Identifies which command failed so error recovery never emits a self-loop.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FailedCommand {
    Health,
    Moved,
    Verify,
    Other,
}

/// Build a structured error output carrying JSON on stdout and a human hint on stderr.
pub fn err_out(
    error: &'static str,
    message: impl Into<String>,
    fix: &'static str,
    human: bool,
    exit_code: ExitCode,
) -> CliOutput {
    let message = message.into();
    let stderr = Some(format!("error ({error}): {message} Run `{fix}`.\n"));
    let envelope = ErrorEnvelope { schema_version: SCHEMA_VERSION, error, message, fix, human };
    CliOutput {
        stdout: format!("{}\n", serde_json::to_string(&envelope).unwrap()),
        stderr,
        exit_code,
    }
}

/// Map configuration loading or site-resolution errors to CLI output.
pub fn config_err(err: ConfigError) -> CliOutput {
    match err {
        ConfigError::NotFound { path } => err_out("missing_config", format!("Config file not found at {path}."), "kokumi onboard", true, ExitCode::Auth),
        ConfigError::InvalidJson(msg) => err_out("invalid_config", format!("Invalid config JSON: {msg}"), "kokumi onboard", true, ExitCode::Auth),
        ConfigError::MissingSite(name) => err_out("unknown_site", format!("Site `{name}` is not in config."), "kokumi onboard", false, ExitCode::BadUsage),
        ConfigError::NoDefaultSite => err_out("ambiguous_site", "Multiple sites configured; pass `--site <name>`.", "kokumi health --site <name>", false, ExitCode::BadUsage),
    }
}

/// Map API transport, auth, scope, rate-limit, and decode errors to CLI output.
pub fn api_err(err: ApiError, origin: FailedCommand) -> CliOutput {
    let fallback = match origin {
        FailedCommand::Health => "kokumi describe",
        FailedCommand::Verify => "kokumi onboard",
        FailedCommand::Moved | FailedCommand::Other => "kokumi health",
    };
    let needs_human = matches!(origin, FailedCommand::Health | FailedCommand::Verify);
    match err {
        ApiError::Unauthorized => {
            let msg = if origin == FailedCommand::Verify {
                "Bearer token rejected by Kokumi Worker. Verify local token matches `wrangler secret put READ_TOKEN`."
            } else {
                "Bearer token rejected by Kokumi Worker."
            };
            err_out("token_invalid", msg, if origin == FailedCommand::Verify { "kokumi onboard" } else { "kokumi describe" }, true, ExitCode::Auth)
        }
        ApiError::ForbiddenScope => err_out("insufficient_scope", "Token scope is not permitted for this route.", "kokumi describe", true, ExitCode::Auth),
        ApiError::RateLimited => err_out("rate_limited", "API rate limit hit for this token. Wait and retry.", "kokumi describe", false, ExitCode::Limit),
        ApiError::HttpStatus { status, body } => err_out("api_error", format!("Kokumi API returned HTTP {status}: {body}"), fallback, needs_human, ExitCode::Error),
        ApiError::Unreachable(msg) => err_out("api_unreachable", format!("Could not reach Kokumi API: {msg}"), fallback, needs_human, ExitCode::Error),
        ApiError::Decode(msg) => err_out("api_decode_error", format!("Unexpected JSON from Kokumi API: {msg}"), fallback, needs_human, ExitCode::Error),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::registry::describe_payload;

    fn assert_live_fix(out: &CliOutput) {
        let json: serde_json::Value = serde_json::from_str(&out.stdout).unwrap();
        let fix = json["fix"].as_str().unwrap();
        if let Some(rest) = fix.strip_prefix("kokumi ") {
            let cmd = rest.split_whitespace().next().unwrap();
            assert!(
                describe_payload().commands.iter().any(|c| c.name == cmd && c.status == "live"),
                "fix `{fix}` must point to a live command"
            );
        }
    }

    #[test]
    fn health_errors_never_self_loop_and_fixes_are_live() {
        let out = api_err(ApiError::Unreachable("timeout".into()), FailedCommand::Health);
        assert!(!out.stdout.contains("\"fix\":\"kokumi health\""));
        assert_live_fix(&out);
        assert_live_fix(&config_err(ConfigError::NotFound { path: "/tmp/x".into() }));
        assert_eq!(api_err(ApiError::ForbiddenScope, FailedCommand::Moved).exit_code, ExitCode::Auth);
        assert_eq!(api_err(ApiError::RateLimited, FailedCommand::Moved).exit_code, ExitCode::Limit);
    }
}
