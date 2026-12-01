use crate::domain::cmd_types::TokenInput;
use crate::domain::command::CliOutput;
use crate::domain::contract::ExitCode;
use crate::domain::errors::err_out;

pub(crate) fn normalize_url(raw: &str) -> Result<String, CliOutput> {
    let trimmed = raw.trim().trim_end_matches('/');
    let ok = trimmed.starts_with("https://")
        || trimmed.starts_with("http://127.0.0.1:")
        || trimmed == "http://127.0.0.1"
        || trimmed.starts_with("http://localhost:")
        || trimmed == "http://localhost"
        || trimmed.starts_with("http://[::1]:")
        || trimmed == "http://[::1]";
    if ok && trimmed.len() > "https://".len() {
        Ok(trimmed.to_string())
    } else {
        Err(err_out(
            "invalid_url",
            "Site URL must start with `https://` (or `http://localhost` for local dev).",
            "kokumi init --url https://<worker-host> --token-env KOKUMI_READ_TOKEN",
            true,
            ExitCode::BadUsage,
        ))
    }
}

pub(crate) fn resolve_token(input: TokenInput) -> Result<String, CliOutput> {
    match input {
        TokenInput::Literal(val) if !val.trim().is_empty() => Ok(val),
        TokenInput::Literal(_) => Err(err_out(
            "empty_token",
            "Token value cannot be empty.",
            "kokumi init --url https://<worker-host> --token-env KOKUMI_READ_TOKEN",
            true,
            ExitCode::BadUsage,
        )),
        TokenInput::EnvVar(var) => match std::env::var(&var) {
            Ok(val) if !val.trim().is_empty() => Ok(val),
            _ => Err(err_out(
                "missing_env_var",
                format!("Environment variable `{var}` is unset or empty."),
                "kokumi onboard",
                true,
                ExitCode::Auth,
            )),
        },
    }
}
