//! Dispatch for the marketing-loop commands, kept out of command.rs for the file limit.
use crate::domain::command::CliOutput;
use crate::domain::parse::CliCommand;
use crate::domain::{handlers_goal as hg, handlers_link as hl, handlers_loop as hloop, handlers_mark as hmark, handlers_token as htok, handlers_token_admin as hta};
use crate::ports::{ApiPort, ConfigPort, DeployPort};

pub fn take(cmd: CliCommand, cfg: &dyn ConfigPort, api: &dyn ApiPort, dep: &dyn DeployPort, now: i64) -> Result<CliOutput, CliCommand> {
    match cmd {
        CliCommand::GoalAdd { site, name, kind, target, steps, opts, local } => Ok(hg::run_goal_add(cfg, api, dep, site.as_deref(), &name, kind, target.as_deref(), &steps, opts, local, now)),
        CliCommand::Reading { site, since, path } => Ok(hloop::run_reading(cfg, api, site.as_deref(), since, path.as_deref())),
        CliCommand::LadderReport { site, name, since, grain } => Ok(hloop::run_ladder(cfg, api, site.as_deref(), &name, since, &grain)),
        CliCommand::SinceReport { site, marker, ladder } => Ok(hloop::run_since(cfg, api, site.as_deref(), &marker, ladder.as_deref())),
        CliCommand::Mark { site, note, path, opts, local } => Ok(hmark::run_mark(cfg, api, dep, site.as_deref(), &note, path.as_deref(), opts, local, now)),
        CliCommand::MarkList { site } => Ok(hmark::run_mark_list(cfg, api, site.as_deref())),
        CliCommand::TokenAdd { site, scope, label, expires, opts, local } => Ok(htok::run_token_add(cfg, dep, site.as_deref(), &scope, &label, expires.as_deref(), opts, local, now)),
        CliCommand::TokenList { local } => Ok(hta::run_token_list(dep, local)),
        CliCommand::TokenRevoke { id, opts, local } => Ok(hta::run_token_revoke(dep, &id, opts, local, now)),
        CliCommand::LinkAdd { site, link, target, utm_source, utm_medium, utm_campaign, utm_content, utm_term, opts, local } => {
            Ok(hl::run_link_add(cfg, api, dep, site.as_deref(), &link, &target, [utm_source, utm_medium, utm_campaign, utm_content, utm_term], opts, local, now))
        }
        other => Err(other),
    }
}
