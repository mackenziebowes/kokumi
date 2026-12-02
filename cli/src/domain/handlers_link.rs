use crate::domain::campaigns::{CampaignWriteRequest, parse_channel_slug, sanitize_link};
use crate::domain::campaigns_md::render_links_md;
use crate::domain::cmd_types::CitationsFormat;
use crate::domain::command::CliOutput;
use crate::domain::config::resolve_site;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::{FailedCommand, api_err, config_err, err_out};
use crate::domain::write_opts::{WriteOptions, resolve_idempotency_key};
use crate::ports::{ApiPort, ConfigPort};

pub fn run_link_list(
    cfg: &dyn ConfigPort,
    api: &dyn ApiPort,
    site_req: Option<&str>,
    channel: Option<String>,
    format: CitationsFormat,
) -> CliOutput {
    let (loaded, warns) = match cfg.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&loaded, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let res = match api.fetch_campaigns(entry, 14, channel.as_deref(), None) {
        Ok(r) => r,
        Err(e) => return api_err(e, FailedCommand::Other),
    };
    if format == CitationsFormat::Markdown {
        return CliOutput { stdout: render_links_md(&res.links), stderr: None, exit_code: ExitCode::Ok };
    }
    let links: Vec<_> = res.links.into_iter().map(sanitize_link).collect();
    let data = serde_json::json!({ "links": links });
    success_out("link list", Some(site.into()), None, data, None, vec!["kokumi campaigns", "kokumi link add"], warns, ExitCode::Ok)
}

pub fn run_link_add(
    cfg: &dyn ConfigPort,
    api: &dyn ApiPort,
    site_req: Option<&str>,
    link: &str,
    target: &str,
    utms: [Option<String>; 5],
    opts: WriteOptions,
    now: i64,
) -> CliOutput {
    let (loaded, warns) = match cfg.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&loaded, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let (ch, slug) = match parse_channel_slug(link) {
        Ok(v) => v,
        Err(msg) => return err_out("invalid_link", msg, "kokumi link add <channel>/<slug> --target /path", false, ExitCode::BadUsage),
    };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "link-add", now, link);
    let [utm_source, utm_medium, utm_campaign, utm_content, utm_term] = utms;
    let payload = CampaignWriteRequest {
        channel: ch, slug, target_path: Some(target.trim().into()),
        utm_source, utm_medium, utm_campaign, utm_content, utm_term, status: "active".into(),
    };
    if opts.dry_run {
        let data = serde_json::json!({ "dry_run": true, "idempotency_key": idem, "request": payload });
        return success_out("link add", Some(site.into()), None, data, None, vec!["kokumi link list"], warns, ExitCode::Ok);
    }
    let worker = match api.post_campaign(entry, &payload, &idem) {
        Ok(r) => r,
        Err(e) => return api_err(e, FailedCommand::Other),
    };
    let data = serde_json::json!({ "dry_run": false, "idempotency_key": idem, "worker": worker });
    success_out("link add", Some(site.into()), None, data, None, vec!["kokumi link list", "kokumi campaigns"], warns, ExitCode::Ok)
}

pub fn run_link_archive(
    cfg: &dyn ConfigPort,
    api: &dyn ApiPort,
    site_req: Option<&str>,
    link: &str,
    opts: WriteOptions,
    now: i64,
) -> CliOutput {
    let (loaded, warns) = match cfg.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&loaded, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let (ch, slug) = match parse_channel_slug(link) {
        Ok(v) => v,
        Err(msg) => return err_out("invalid_link", msg, "kokumi link archive <channel>/<slug>", false, ExitCode::BadUsage),
    };
    let idem = resolve_idempotency_key(opts.idempotency_key.as_deref(), "link-archive", now, link);
    let payload = CampaignWriteRequest {
        channel: ch, slug, target_path: None, utm_source: None, utm_medium: None,
        utm_campaign: None, utm_content: None, utm_term: None, status: "archived".into(),
    };
    if opts.dry_run {
        let data = serde_json::json!({ "dry_run": true, "idempotency_key": idem, "request": payload });
        return success_out("link archive", Some(site.into()), None, data, None, vec!["kokumi link list"], warns, ExitCode::Ok);
    }
    let worker = match api.post_campaign(entry, &payload, &idem) {
        Ok(r) => r,
        Err(e) => return api_err(e, FailedCommand::Other),
    };
    let data = serde_json::json!({ "dry_run": false, "idempotency_key": idem, "worker": worker });
    success_out("link archive", Some(site.into()), None, data, None, vec!["kokumi link list"], warns, ExitCode::Ok)
}
