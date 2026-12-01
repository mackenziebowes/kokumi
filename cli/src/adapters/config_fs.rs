use std::env;
use std::fs;
use std::path::{Path, PathBuf};

use crate::domain::config::{CliConfig, ConfigError, serialize_config};
use crate::domain::onboard::OnboardStateFile;
use crate::ports::ConfigPort;

/// File-system config adapter reading `$KOKUMI_CONFIG` or `~/.config/kokumi/config.json`.
pub struct FsConfigAdapter {
    path_override: Option<PathBuf>,
}

impl FsConfigAdapter {
    pub fn from_env() -> Self {
        Self { path_override: env::var_os("KOKUMI_CONFIG").map(PathBuf::from) }
    }

    pub fn at(path: impl Into<PathBuf>) -> Self {
        Self { path_override: Some(path.into()) }
    }

    fn resolve_path(&self) -> PathBuf {
        if let Some(p) = &self.path_override {
            return p.clone();
        }
        let home = env::var_os("HOME").map(PathBuf::from).unwrap_or_else(|| PathBuf::from("."));
        home.join(".config").join("kokumi").join("config.json")
    }

    fn state_path(&self, site: &str) -> PathBuf {
        let safe: String = site.chars().filter(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_')).collect();
        let name = if safe.is_empty() { "default" } else { &safe };
        let base = self.resolve_path().parent().map(Path::to_path_buf).unwrap_or_else(|| PathBuf::from("."));
        base.join("state").join(format!("{name}.json"))
    }
}

fn write_mode_600(path: &Path, content: &str) -> Result<(), ConfigError> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| ConfigError::InvalidJson(format!("mkdir {}: {e}", parent.display())))?;
    }
    fs::write(path, content).map_err(|e| ConfigError::InvalidJson(format!("write {}: {e}", path.display())))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(path, fs::Permissions::from_mode(0o600))
            .map_err(|e| ConfigError::InvalidJson(format!("chmod 600 {}: {e}", path.display())))?;
    }
    Ok(())
}

impl ConfigPort for FsConfigAdapter {
    fn load(&self) -> Result<(CliConfig, Vec<String>), ConfigError> {
        let path = self.resolve_path();
        let raw = fs::read_to_string(&path).map_err(|_| ConfigError::NotFound { path: path.display().to_string() })?;
        let cfg: CliConfig = serde_json::from_str(&raw).map_err(|e| ConfigError::InvalidJson(e.to_string()))?;

        let mut warnings = Vec::new();
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            if let Ok(meta) = fs::metadata(&path) {
                let mode = meta.permissions().mode() & 0o777;
                if mode & 0o077 != 0 {
                    warnings.push(format!("Config file {} has mode {:o}; tighten to chmod 600.", path.display(), mode));
                }
            }
        }
        Ok((cfg, warnings))
    }

    fn save(&self, cfg: &CliConfig) -> Result<(), ConfigError> {
        write_mode_600(&self.resolve_path(), &serialize_config(cfg))
    }

    fn load_state(&self, site: &str) -> Result<OnboardStateFile, ConfigError> {
        let path = self.state_path(site);
        let Ok(raw) = fs::read_to_string(&path) else {
            return Ok(OnboardStateFile::new(site, None));
        };
        serde_json::from_str(&raw).map_err(|e| ConfigError::InvalidJson(e.to_string()))
    }

    fn save_state(&self, state: &OnboardStateFile) -> Result<(), ConfigError> {
        let body = serde_json::to_string_pretty(state).map_err(|e| ConfigError::InvalidJson(e.to_string()))?;
        write_mode_600(&self.state_path(&state.site), &body)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::config::{SecretToken, SiteEntry};
    use crate::domain::onboard::{OnboardStage, advance_stage};

    #[test]
    fn loads_config_warns_open_perms_and_saves_mode_600_roundtrip() {
        let dir = env::temp_dir().join(format!("kokumi-cfg-test-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        let path = dir.join("config.json");
        let adapter = FsConfigAdapter::at(&path);

        let mut cfg = CliConfig::default();
        cfg.default_site = Some("main".into());
        cfg.sites.insert("main".into(), SiteEntry { url: "https://a.test".into(), token: SecretToken::new("r"), write_token: Some(SecretToken::new("w")) });
        adapter.save(&cfg).unwrap();

        let (loaded, warnings) = adapter.load().unwrap();
        assert_eq!(loaded.sites["main"].url, "https://a.test");
        assert!(warnings.is_empty());

        let mut st = adapter.load_state("main").unwrap();
        assert!(advance_stage(&mut st, OnboardStage::Initialized, "init"));
        adapter.save_state(&st).unwrap();
        assert_eq!(adapter.load_state("main").unwrap().stage, OnboardStage::Initialized);

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            fs::set_permissions(&path, fs::Permissions::from_mode(0o644)).unwrap();
            assert!(!adapter.load().unwrap().1.is_empty());
        }
        let _ = fs::remove_dir_all(&dir);
    }
}
