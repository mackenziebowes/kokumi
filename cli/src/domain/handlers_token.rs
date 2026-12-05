//! Owner token commands. Wrangler auth is the credential; D1 stores only the hash.
use crate::domain::command::CliOutput;
use crate::domain::config::{CliConfig, SecretToken, resolve_site};
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::{config_err, err_out};
use crate::domain::token;
use crate::domain::write_opts::WriteOptions;
use crate::ports::{ConfigPort, DeployPort};

pub fn ensure_config(config: &dyn ConfigPort, deploy: &dyn DeployPort, site_req: Option<&str>, local: bool, now_secs: i64) -> Result<Vec<String>, String> {
    let (cfg, _) = config.load().map_err(|e| format!("{e:?}"))?;
    let (name, entry) = resolve_site(&cfg, site_req).map_err(|e| format!("{e:?}"))?;
    if entry.config_token.is_some() || entry.write_token.is_some() { return Ok(vec![]); }
    let mut warnings = Vec::new();
    let _ = save_scope(config, deploy, name, "config", "owner-config", Some(12 * 3_600_000), local, now_secs, false, &mut warnings)?;
    warnings.push("Minted a 12 hour config token and saved it in the local site config.".into());
    Ok(warnings)
}

pub fn run_token_add(config: &dyn ConfigPort, deploy: &dyn DeployPort, site_req: Option<&str>, scope: &str, label: &str, expires: Option<&str>, opts: WriteOptions, local: bool, now_secs: i64) -> CliOutput {
    let scope = match token::parse_scope(scope) {
        Some(s) => s,
        None => return err_out("invalid_scope", format!("Unknown scope `{scope}`."), "kokumi token add --scope read|config|write --label owner", false, ExitCode::BadUsage),
    };
    let ttl = match expires {
        Some(raw) => match token::parse_ttl_ms(raw) {
            Some(ms) => Some(ms),
            None => return err_out("invalid_expires", format!("`--expires {raw}` must look like 30d, 12h, or 45m."), "kokumi token add --scope read --expires 30d", false, ExitCode::BadUsage),
        },
        None => None,
    };
    if opts.dry_run {
        let data = serde_json::json!({"dry_run": true, "scope": scope, "label": label, "expires": expires, "local": local});
        return success_out("token add", site_req.map(|s| s.to_string()), None, data, None, vec!["kokumi token list"], vec![], ExitCode::Ok);
    }
    let (cfg, _) = match config.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (name, _) = match resolve_site(&cfg, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let mut warnings = Vec::new();
    let minted = match save_scope(config, deploy, name, scope, label, ttl, local, now_secs, true, &mut warnings) {
        Ok(v) => v,
        Err(msg) => return err_out("token_mint_failed", msg, "kokumi token add --scope config --label owner --local", true, ExitCode::Error),
    };
    let data = serde_json::json!({
        "token_id": minted.0, "scope": scope, "token": minted.1, "expires_at": minted.2, "local": local,
        "shown_once": true,
    });
    success_out("token add", Some(name.to_string()), None, data, None, vec!["kokumi token list", "kokumi goal add"], warnings, ExitCode::Ok)
}

fn save_scope(config: &dyn ConfigPort, deploy: &dyn DeployPort, site: &str, scope: &str, label: &str, ttl_ms: Option<i64>, local: bool, now_secs: i64, reveal: bool, warnings: &mut Vec<String>) -> Result<(String, String, Option<i64>), String> {
    let entropy = token::read_entropy()?;
    let minted = token::mint_sql(scope, label, now_secs.saturating_mul(1000), ttl_ms, &entropy).map_err(|e| e.to_string())?;
    let _ = deploy.d1_execute(&minted.sql, local)?;
    let (mut cfg, mut found) = config.load().map_err(|e| format!("{e:?}"))?;
    warnings.append(&mut found);
    store_token(&mut cfg, site, scope, &minted.raw)?;
    config.save(&cfg).map_err(|e| format!("{e:?}"))?;
    let raw = if reveal { minted.raw } else { String::new() };
    Ok((minted.token_id, raw, minted.expires_at))
}

fn store_token(cfg: &mut CliConfig, site: &str, scope: &str, raw: &str) -> Result<(), String> {
    let entry = cfg.sites.get_mut(site).ok_or_else(|| format!("unknown site `{site}`"))?;
    let secret = SecretToken::new(raw);
    match scope {
        "read" => entry.token = secret,
        "write" | "admin" => entry.write_token = Some(secret),
        _ => entry.config_token = Some(secret),
    }
    Ok(())
}
