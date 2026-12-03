use crate::domain::config::resolve_site;
use crate::domain::contract::ExitCode;
use crate::domain::errors::config_err;
use crate::domain::{
    handlers as h, handlers_campaigns as hcmp, handlers_citations as hc, handlers_deploy as hd,
    handlers_handover as hh, handlers_link as hl, handlers_onboard as ho, handlers_setup as hs,
    handlers_status as hst, handlers_verify as hv,
};
use crate::domain::parse::CliCommand;
use crate::ports::{ApiPort, ConfigPort, DeployPort};

pub use crate::domain::command_pure::execute;

/// Pure execution result ready for an OutputPort adapter.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CliOutput {
    pub stdout: String,
    pub stderr: Option<String>,
    pub exit_code: ExitCode,
}

struct NoDeploy;
impl DeployPort for NoDeploy {
    fn check_wrangler_auth(&self) -> Result<bool, String> { Err("no deploy port".into()) }
    fn run_deploy(&self, _c: Option<&str>) -> Result<String, String> { Err("no deploy port".into()) }
}

pub fn execute_with_ports(cmd: CliCommand, config: &dyn ConfigPort, api: &dyn ApiPort, now: i64) -> CliOutput {
    execute_with_all_ports(cmd, config, api, &NoDeploy, now)
}

pub fn execute_with_all_ports(cmd: CliCommand, cfg: &dyn ConfigPort, api: &dyn ApiPort, dep: &dyn DeployPort, now: i64) -> CliOutput {
    let site_req = match cmd {
        CliCommand::Onboard { site, format } => return hst::run_onboard(cfg, dep, site.as_deref(), format),
        CliCommand::Init { site, url, token, write_token, opts } => return hs::run_init(cfg, site, url, token, write_token, opts, now),
        CliCommand::Deploy { site, config_file, apply_schema, init_config, opts } => return hd::run_deploy(cfg, dep, site.as_deref(), config_file.as_deref(), apply_schema, init_config, opts, now),
        CliCommand::Snippet { site, platform, cloudflare_proxied: cf, prod_host, opts } => return hv::run_snippet(cfg, site.as_deref(), platform, cf, prod_host.as_deref(), opts, now),
        CliCommand::Verify { site, path, opts } => return hv::run_verify(cfg, api, site.as_deref(), path.as_deref(), opts, now),
        CliCommand::Import { site, source, file, opts } => return ho::run_import(cfg, api, site.as_deref(), source, &file, opts, now),
        CliCommand::GoalAdd { site, name, kind, target, opts } => return ho::run_goal_add(cfg, api, site.as_deref(), &name, kind, &target, opts, now),
        CliCommand::DigestOn { site, schedule, opts } => return hh::run_digest_on(cfg, site.as_deref(), schedule, opts, now),
        CliCommand::Handover { site, opts } => return hh::run_handover(cfg, api, site.as_deref(), opts, now),
        CliCommand::Campaigns { site, since, channel, campaign, budget, format } => return hcmp::run_campaigns(cfg, api, site.as_deref(), since, channel, campaign, budget, format, now),
        CliCommand::LinkAdd { site, link, target, utm_source, utm_medium, utm_campaign, utm_content, utm_term, opts } => return hl::run_link_add(cfg, api, site.as_deref(), &link, &target, [utm_source, utm_medium, utm_campaign, utm_content, utm_term], opts, now),
        CliCommand::LinkList { site, channel, format } => return hl::run_link_list(cfg, api, site.as_deref(), channel, format),
        CliCommand::LinkArchive { site, link, opts } => return hl::run_link_archive(cfg, api, site.as_deref(), &link, opts, now),
        CliCommand::Health { ref site } | CliCommand::Moved { ref site, .. } | CliCommand::Post { ref site, .. } | CliCommand::Agents { ref site, .. } | CliCommand::Citations { ref site, .. } | CliCommand::Privacy { ref site, .. } => site.as_deref(),
        _ => return execute(cmd),
    };
    let (loaded, warns) = match cfg.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&loaded, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    match cmd {
        CliCommand::Health { .. } => h::run_health(site, entry, api, now, warns),
        CliCommand::Moved { since, all, mode, budget, .. } => h::run_moved(site, entry, api, since, now, all, mode, budget, warns),
        CliCommand::Post { slug, .. } => h::run_post(site, entry, api, &slug, now, warns),
        CliCommand::Agents { since, cited, by_page: false, .. } => h::run_agents(site, entry, api, since, cited, now, warns),
        CliCommand::Agents { since, by_page: true, state, meta, budget, format, .. } => hc::run_citations("agents", site, entry, api, since, state, meta, budget, format, now, warns),
        CliCommand::Citations { since, state, meta, budget, format, .. } => hc::run_citations("citations", site, entry, api, since, state, meta, budget, format, now, warns),
        CliCommand::Privacy { table, format, .. } => h::run_privacy(site, entry, api, table, format, warns),
        _ => unreachable!(),
    }
}
