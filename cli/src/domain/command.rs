use crate::domain::config::resolve_site;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::{config_err, err_out};
use crate::domain::{handlers as h, handlers_deploy as hd, handlers_handover as hh, handlers_onboard as ho, handlers_setup as hs, handlers_status as hst, handlers_verify as hv};
use crate::domain::parse::{CliCommand, DescribeFormat};
use crate::domain::registry::describe_payload;
use crate::domain::skill::{render_onboarding_skill, render_read_skill};
use crate::ports::{ApiPort, ConfigPort, DeployPort};

/// Pure execution result ready for an OutputPort adapter.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CliOutput {
    pub stdout: String,
    pub stderr: Option<String>,
    pub exit_code: ExitCode,
}

/// Execute pure commands that need no ports.
pub fn execute(cmd: CliCommand) -> CliOutput {
    let sp = describe_payload();
    match cmd {
        CliCommand::Describe { format: DescribeFormat::ReadSkill } => CliOutput { stdout: render_read_skill(&sp), stderr: None, exit_code: ExitCode::Ok },
        CliCommand::Describe { format: DescribeFormat::OnboardingSkill } => CliOutput { stdout: render_onboarding_skill(&sp), stderr: None, exit_code: ExitCode::Ok },
        CliCommand::Describe { format: DescribeFormat::Json } => success_out("describe", None, None, sp, None, vec!["kokumi describe --format skill", "kokumi health"], vec![], ExitCode::Ok),
        CliCommand::Version => success_out("version", None, None, serde_json::json!({"cli_version": env!("CARGO_PKG_VERSION")}), None, vec!["kokumi describe"], vec![], ExitCode::Ok),
        CliCommand::SubcommandHelp { name } => success_out("help", None, None, sp.commands.into_iter().find(|c| c.name == name), None, vec!["kokumi describe"], vec![], ExitCode::Ok),
        CliCommand::Help => success_out("help", None, None, sp, None, vec!["kokumi describe", "kokumi describe --format skill"], vec![], ExitCode::Ok),
        CliCommand::Invalid { code, message, fix } => err_out(code, message, fix, false, ExitCode::BadUsage),
        _ => err_out("missing_ports", "Requires ports.", "kokumi describe", false, ExitCode::Error),
    }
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
        CliCommand::Deploy { site, config_file, opts } => return hd::run_deploy(cfg, dep, site.as_deref(), config_file.as_deref(), opts, now),
        CliCommand::Snippet { site, platform, cloudflare_proxied: cf, opts } => return hv::run_snippet(cfg, site.as_deref(), platform, cf, opts, now),
        CliCommand::Verify { site, path, opts } => return hv::run_verify(cfg, api, site.as_deref(), path.as_deref(), opts, now),
        CliCommand::Import { site, source, file, opts } => return ho::run_import(cfg, api, site.as_deref(), source, &file, opts, now),
        CliCommand::GoalAdd { site, name, kind, target, opts } => return ho::run_goal_add(cfg, api, site.as_deref(), &name, kind, &target, opts, now),
        CliCommand::DigestOn { site, schedule, opts } => return hh::run_digest_on(cfg, site.as_deref(), schedule, opts, now),
        CliCommand::Handover { site, opts } => return hh::run_handover(cfg, api, site.as_deref(), opts, now),
        CliCommand::Health { ref site } | CliCommand::Moved { ref site, .. } | CliCommand::Post { ref site, .. } | CliCommand::Agents { ref site, .. } | CliCommand::Privacy { ref site, .. } => site.as_deref(),
        _ => return execute(cmd),
    };
    let (loaded, warns) = match cfg.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&loaded, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    match cmd {
        CliCommand::Health { .. } => h::run_health(site, entry, api, now, warns),
        CliCommand::Moved { since, all, mode, budget, .. } => h::run_moved(site, entry, api, since, now, all, mode, budget, warns),
        CliCommand::Post { slug, .. } => h::run_post(site, entry, api, &slug, now, warns),
        CliCommand::Agents { since, cited, .. } => h::run_agents(site, entry, api, since, cited, now, warns),
        CliCommand::Privacy { table, format, .. } => h::run_privacy(site, entry, api, table, format, warns),
        _ => unreachable!(),
    }
}
