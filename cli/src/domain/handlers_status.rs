use crate::domain::cmd_types::OnboardFormat;
use crate::domain::command::CliOutput;
use crate::domain::config::{ConfigError, resolve_site};
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::config_err;
use crate::domain::onboard_next::render_onboard_human;
use crate::domain::onboard_report::{WranglerStatus, build_onboard_report};
use crate::ports::{ConfigPort, DeployPort};

/// Report current onboarding readiness, checklist status, and the next command to run.
pub fn run_onboard(config: &dyn ConfigPort, deploy: &dyn DeployPort, site_req: Option<&str>, format: OnboardFormat) -> CliOutput {
    let prereqs = deploy.check_local_prereqs();
    let wrangler = match deploy.check_wrangler_auth() {
        Ok(true) => WranglerStatus::Authenticated,
        Ok(false) => WranglerStatus::NotLoggedIn,
        Err(detail) => WranglerStatus::Missing { detail },
    };

    let (site, configured, has_write, state, warnings, next) = match config.load() {
        Ok((cfg, warnings)) => {
            let (site, entry) = match resolve_site(&cfg, site_req) {
                Ok(found) => found,
                Err(err) => return config_err(err),
            };
            let state = match config.load_state(site) {
                Ok(st) => st,
                Err(err) => return config_err(err),
            };
            (site.to_string(), true, entry.write_token.is_some(), state, warnings, None)
        }
        Err(ConfigError::NotFound { .. }) => {
            let site = site_req.unwrap_or("main");
            let state = match config.load_state(site) {
                Ok(st) => st,
                Err(err) => return config_err(err),
            };
            (site.to_string(), false, false, state, vec![], Some(vec!["kokumi describe --format onboarding-skill", "kokumi deploy"]))
        }
        Err(err) => return config_err(err),
    };

    let report = build_onboard_report(&site, configured, has_write, &state, wrangler, prereqs);
    if format == OnboardFormat::Human {
        return CliOutput { stdout: render_onboard_human(&report), stderr: None, exit_code: ExitCode::Ok };
    }
    let next_cmds = next.unwrap_or_else(|| {
        if report.complete {
            vec!["kokumi health", "kokumi describe --format skill"]
        } else {
            match report.next_action.step {
                "init" => vec!["kokumi init"],
                "deploy" => vec!["kokumi deploy --dry-run", "kokumi deploy"],
                "snippet" => vec!["kokumi snippet --platform html"],
                "verify" => vec!["kokumi verify"],
                _ => vec!["kokumi handover --dry-run", "kokumi handover"],
            }
        }
    });
    let site_out = if configured { Some(site) } else { None };
    success_out("onboard", site_out, None, report, None, next_cmds, warnings, ExitCode::Ok)
}
