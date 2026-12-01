use serde::Serialize;

use crate::domain::command::CliOutput;
use crate::domain::contract::{ExitCode, SCHEMA_VERSION};

/// Time window metadata for time-bounded responses.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct WindowMeta {
    pub since: String,
    pub until: String,
    pub tz: String,
}

/// Summary of rows filtered out by default thresholds or token budgets.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct OmittedSummary {
    pub count: usize,
    pub why: String,
    pub get: String,
}

/// Standard JSON envelope for successful CLI commands.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct SuccessEnvelope<T: Serialize> {
    pub schema_version: u32,
    pub command: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub site: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub window: Option<WindowMeta>,
    pub data: T,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub omitted: Option<OmittedSummary>,
    pub next: Vec<String>,
    pub warnings: Vec<String>,
}

/// Standard JSON envelope for CLI errors, printed to stdout for single-stream parsing.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct ErrorEnvelope {
    pub schema_version: u32,
    pub error: &'static str,
    pub message: String,
    pub fix: &'static str,
    pub human: bool,
}

/// Serialize a `SuccessEnvelope` into a `CliOutput`.
pub fn success_out<T: Serialize>(
    command: &'static str,
    site: Option<String>,
    window: Option<WindowMeta>,
    data: T,
    omitted: Option<OmittedSummary>,
    next: Vec<&str>,
    warnings: Vec<String>,
    exit_code: ExitCode,
) -> CliOutput {
    let envelope = SuccessEnvelope {
        schema_version: SCHEMA_VERSION, command, site, window, data, omitted,
        next: next.into_iter().map(String::from).collect(),
        warnings,
    };
    CliOutput { stdout: format!("{}\n", serde_json::to_string(&envelope).unwrap()), stderr: None, exit_code }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::contract::SCHEMA_VERSION;

    #[test]
    fn envelopes_keep_required_fields() {
        let env = SuccessEnvelope {
            schema_version: SCHEMA_VERSION,
            command: "describe",
            site: None,
            window: None,
            data: serde_json::json!({ "ok": true }),
            omitted: None,
            next: vec!["kokumi health".to_string()],
            warnings: vec![],
        };
        let value = serde_json::to_value(env).unwrap();
        assert!(value.get("site").is_none() && value.get("window").is_none() && value.get("omitted").is_none());
        assert_eq!(value["schema_version"], 1);
    }
}
