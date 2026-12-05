use std::collections::BTreeMap;
use std::fmt;

use serde::Deserialize;

/// Bearer token that never prints its underlying secret in logs or errors.
#[derive(Clone, PartialEq, Eq, Deserialize)]
#[serde(transparent)]
pub struct SecretToken(String);

impl SecretToken {
    pub fn new(raw: impl Into<String>) -> Self {
        Self(raw.into())
    }

    pub fn expose(&self) -> &str {
        &self.0
    }
}

impl fmt::Debug for SecretToken {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("[REDACTED]")
    }
}

impl fmt::Display for SecretToken {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("[REDACTED]")
    }
}

/// Per-site endpoint, read token, and optional temporary onboarding write token.
#[derive(Debug, Clone, PartialEq, Eq, Deserialize)]
pub struct SiteEntry {
    pub url: String,
    pub token: SecretToken,
    #[serde(default)]
    pub write_token: Option<SecretToken>,
    #[serde(default)]
    pub config_token: Option<SecretToken>,
}

impl SiteEntry {
    pub fn write_or_read_token(&self) -> &SecretToken {
        self.write_token.as_ref().unwrap_or(&self.token)
    }

    /// Bearer for goals, links, and markers: config, then write, then read.
    pub fn config_bearer(&self) -> &SecretToken {
        self.config_token.as_ref().or(self.write_token.as_ref()).unwrap_or(&self.token)
    }

    pub fn drop_write_token(&mut self) -> bool {
        self.write_token.take().is_some()
    }
}

/// Multi-site CLI configuration.
#[derive(Debug, Clone, PartialEq, Eq, Default, Deserialize)]
pub struct CliConfig {
    pub default_site: Option<String>,
    pub sites: BTreeMap<String, SiteEntry>,
}

/// Explicitly serialize `CliConfig` for mode-600 disk persistence without adding `Serialize` to `SecretToken`.
pub fn serialize_config(cfg: &CliConfig) -> String {
    let sites: serde_json::Map<String, serde_json::Value> = cfg.sites.iter().map(|(k, v)| {
        let mut obj = serde_json::Map::new();
        obj.insert("url".into(), serde_json::json!(v.url));
        obj.insert("token".into(), serde_json::json!(v.token.expose()));
        if let Some(wt) = &v.write_token {
            obj.insert("write_token".into(), serde_json::json!(wt.expose()));
        }
        if let Some(ct) = &v.config_token {
            obj.insert("config_token".into(), serde_json::json!(ct.expose()));
        }
        (k.clone(), serde_json::Value::Object(obj))
    }).collect();
    serde_json::to_string_pretty(&serde_json::json!({
        "default_site": cfg.default_site,
        "sites": serde_json::Value::Object(sites),
    }))
    .unwrap_or_else(|_| "{}".into())
}

/// Configuration resolution and loading errors.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ConfigError {
    NotFound { path: String },
    InvalidJson(String),
    MissingSite(String),
    NoDefaultSite,
}

/// Resolve the requested site or fall back to `default_site` / sole configured site.
pub fn resolve_site<'a>(
    cfg: &'a CliConfig,
    requested: Option<&str>,
) -> Result<(&'a str, &'a SiteEntry), ConfigError> {
    if let Some(name) = requested {
        return cfg
            .sites
            .get_key_value(name)
            .map(|(k, v)| (k.as_str(), v))
            .ok_or_else(|| ConfigError::MissingSite(name.to_string()));
    }
    if let Some(default) = cfg.default_site.as_deref() {
        return cfg
            .sites
            .get_key_value(default)
            .map(|(k, v)| (k.as_str(), v))
            .ok_or_else(|| ConfigError::MissingSite(default.to_string()));
    }
    if cfg.sites.len() == 1
        && let Some((k, v)) = cfg.sites.iter().next()
    {
        return Ok((k.as_str(), v));
    }
    Err(ConfigError::NoDefaultSite)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn secret_token_redacts_debug_and_display() {
        let token = SecretToken::new("super-secret-value");
        assert_eq!(format!("{token}"), "[REDACTED]");
        assert_eq!(format!("{token:?}"), "[REDACTED]");
        assert_eq!(token.expose(), "super-secret-value");
    }

    #[test]
    fn resolves_single_site_automatically_and_rejects_ambiguous_config() {
        let single: CliConfig = serde_json::from_str(
            r#"{"sites":{"blog":{"url":"https://a.test","token":"tok1"}}}"#,
        )
        .unwrap();
        let (name, entry) = resolve_site(&single, None).unwrap();
        assert_eq!(name, "blog");
        assert_eq!(entry.url, "https://a.test");

        let multi: CliConfig = serde_json::from_str(
            r#"{"sites":{"a":{"url":"https://a.test","token":"t1"},"b":{"url":"https://b.test","token":"t2"}}}"#,
        )
        .unwrap();
        assert_eq!(resolve_site(&multi, None), Err(ConfigError::NoDefaultSite));
        assert_eq!(resolve_site(&multi, Some("b")).unwrap().0, "b");
    }
}
