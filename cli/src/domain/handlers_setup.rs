use crate::domain::cmd_types::TokenInput;
use crate::domain::command::CliOutput;
use crate::domain::config::{CliConfig, SecretToken, SiteEntry};
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::config_err;
use crate::domain::init_validate::{normalize_url, resolve_token};
use crate::domain::onboard::{OnboardStage, OnboardStateFile, advance_stage};
use crate::domain::write_opts::{WriteOptions, resolve_idempotency_key};
use crate::ports::ConfigPort;

pub fn run_init(
    config: &dyn ConfigPort,
    site: String,
    url: String,
    token: TokenInput,
    write_token: Option<TokenInput>,
    opts: WriteOptions,
    now: i64,
) -> CliOutput {
    let clean_url = match normalize_url(&url) { Ok(u) => u, Err(e) => return e };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "init", now, &site);
    let rtok = match resolve_token(token) { Ok(t) => t, Err(e) => return e };
    let wtok = match write_token { Some(w) => match resolve_token(w) { Ok(t) => Some(t), Err(e) => return e }, None => None };
    let has_write = wtok.is_some();
    let mut extra = if has_write { vec![] } else { vec!["No write token set; pass --write-token-env for import/goal add.".into()] };
    if opts.dry_run {
        let d = serde_json::json!({"dry_run": true, "idempotency_key": idem, "site": site, "url": clean_url, "has_write_token": has_write, "stage": "initialized"});
        return success_out("init", Some(site), None, d, None, vec!["kokumi deploy", "kokumi snippet"], extra, ExitCode::Ok);
    }
    let (mut cfg, mut warns) = config.load().unwrap_or_else(|_| (CliConfig::default(), vec![]));
    warns.append(&mut extra);
    cfg.sites.insert(site.clone(), SiteEntry { url: clean_url.clone(), token: SecretToken::new(rtok), write_token: wtok.map(SecretToken::new), config_token: None });
    if cfg.default_site.is_none() || cfg.sites.len() == 1 { cfg.default_site = Some(site.clone()); }
    if let Err(err) = config.save(&cfg) { return config_err(err); }
    let mut st = config.load_state(&site).unwrap_or_else(|_| OnboardStateFile::new(&site, Some(clean_url.clone())));
    st.domain = Some(clean_url.clone());
    advance_stage(&mut st, OnboardStage::Initialized, "init");
    let _ = config.save_state(&st);
    let d = serde_json::json!({"dry_run": false, "idempotency_key": idem, "site": site, "url": clean_url, "has_write_token": has_write, "stage": st.stage});
    success_out("init", Some(site), None, d, None, vec!["kokumi deploy", "kokumi snippet"], warns, ExitCode::Ok)
}
