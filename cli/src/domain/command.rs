use crate::domain::config::resolve_site;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::{config_err, err_out};
use crate::domain::{handlers as h, handlers_handover as hh, handlers_onboard as ho, handlers_setup as hs, handlers_verify as hv};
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

/// Execute pure commands that need no config or network ports.
pub fn execute(cmd: CliCommand) -> CliOutput {
    let sp = describe_payload();
    match cmd {
        CliCommand::Describe { format: DescribeFormat::ReadSkill } => CliOutput { stdout: render_read_skill(&sp), stderr: None, exit_code: ExitCode::Ok },
        CliCommand::Describe { format: DescribeFormat::OnboardingSkill } => CliOutput { stdout: render_onboarding_skill(&sp), stderr: None, exit_code: ExitCode::Ok },
        CliCommand::Describe { format: DescribeFormat::Json } => success_out("describe", None, None, sp, None, vec!["kokumi describe --format skill", "kokumi health"], vec![], ExitCode::Ok),
        CliCommand::Version => success_out("version", None, None, serde_json::json!({ "cli_version": env!("CARGO_PKG_VERSION") }), None, vec!["kokumi describe"], vec![], ExitCode::Ok),
        CliCommand::SubcommandHelp { name } => success_out("help", None, None, sp.commands.into_iter().find(|c| c.name == name), None, vec!["kokumi describe"], vec![], ExitCode::Ok),
        CliCommand::Help => success_out("help", None, None, sp, None, vec!["kokumi describe", "kokumi describe --format skill"], vec![], ExitCode::Ok),
        CliCommand::Invalid { code, message, fix } => err_out(code, message, fix, false, ExitCode::BadUsage),
        _ => err_out("missing_ports", "Command requires config and API ports.", "kokumi describe", false, ExitCode::Error),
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

pub fn execute_with_all_ports(cmd: CliCommand, cfg_port: &dyn ConfigPort, api: &dyn ApiPort, deploy: &dyn DeployPort, now: i64) -> CliOutput {
    let site_req = match cmd {
        CliCommand::Init { site, url, token, write_token, opts } => return hs::run_init(cfg_port, site, url, token, write_token, opts, now),
        CliCommand::Deploy { site, config_file, opts } => return hs::run_deploy(cfg_port, deploy, site.as_deref(), config_file.as_deref(), opts, now),
        CliCommand::Snippet { site, platform, cloudflare_proxied, opts } => return hv::run_snippet(cfg_port, site.as_deref(), platform, cloudflare_proxied, opts, now),
        CliCommand::Verify { site, path, opts } => return hv::run_verify(cfg_port, api, site.as_deref(), &path, opts, now),
        CliCommand::Import { site, source, file, opts } => return ho::run_import(cfg_port, api, site.as_deref(), source, &file, opts, now),
        CliCommand::GoalAdd { site, name, kind, target, opts } => return ho::run_goal_add(cfg_port, api, site.as_deref(), &name, kind, &target, opts, now),
        CliCommand::DigestOn { site, schedule, opts } => return hh::run_digest_on(cfg_port, site.as_deref(), schedule, opts, now),
        CliCommand::Handover { site, opts } => return hh::run_handover(cfg_port, api, site.as_deref(), opts, now),
        CliCommand::Health { ref site } | CliCommand::Moved { ref site, .. } | CliCommand::Post { ref site, .. } | CliCommand::Agents { ref site, .. } | CliCommand::Privacy { ref site, .. } => site.as_deref(),
        _ => return execute(cmd),
    };
    let (cfg, warnings) = match cfg_port.load() { Ok(loaded) => loaded, Err(err) => return config_err(err) };
    let (site_name, entry) = match resolve_site(&cfg, site_req) { Ok(found) => found, Err(err) => return config_err(err) };
    match cmd {
        CliCommand::Health { .. } => h::run_health(site_name, entry, api, now, warnings),
        CliCommand::Moved { since, all, mode, budget, .. } => h::run_moved(site_name, entry, api, since, now, all, mode, budget, warnings),
        CliCommand::Post { slug, .. } => h::run_post(site_name, entry, api, &slug, now, warnings),
        CliCommand::Agents { since, cited, .. } => h::run_agents(site_name, entry, api, since, cited, now, warnings),
        CliCommand::Privacy { table, format, .. } => h::run_privacy(site_name, entry, api, table, format, warnings),
        _ => unreachable!(),
    }
}
