use crate::domain::budget::DisclosureMode;
pub use crate::domain::cmd_types::{CliCommand, DescribeFormat};
use crate::domain::flags::{bad, parse_since, take_budget, take_val};
use crate::domain::flags_campaigns::parse_campaigns;
use crate::domain::flags_citations::{parse_agents, parse_citations};
use crate::domain::flags_cmd::{parse_describe, parse_health, parse_post, parse_privacy};
use crate::domain::flags_goals::{parse_digest, parse_goal};
use crate::domain::flags_loop::{parse_ladder, parse_reading, parse_since_cmd};
use crate::domain::flags_mark::{parse_handover, parse_mark};
use crate::domain::flags_token::parse_token;
use crate::domain::flags_init::{parse_init, parse_onboard};
use crate::domain::flags_link::parse_link;
use crate::domain::flags_onboard::{parse_deploy, parse_snippet};
use crate::domain::flags_verify::{parse_import, parse_verify};
use crate::domain::window::SinceWindow;

/// Parse CLI arguments into an explicit command state.
pub fn parse_args(args: &[String]) -> CliCommand {
    let Some(first) = args.first().map(String::as_str) else {
        return bad("missing_command", "No command provided.", "kokumi onboard");
    };
    match first {
        "-V" | "--version" if args.len() == 1 => CliCommand::Version,
        "-h" | "--help" | "help" if args.len() == 1 => CliCommand::Help,
        "-h" | "--help" | "help" => bad("unexpected_args", format!("Unexpected `{}` after `{first}`.", args[1]), "kokumi --help"),
        "describe" => parse_describe(&args[1..]),
        "health" => parse_health(&args[1..]),
        "moved" => parse_moved(&args[1..]),
        "post" => parse_post(&args[1..]),
        "agents" => parse_agents(&args[1..]),
        "citations" => parse_citations(&args[1..]),
        "campaigns" => parse_campaigns(&args[1..]),
        "link" => parse_link(&args[1..]),
        "privacy" => parse_privacy(&args[1..]),
        "onboard" => parse_onboard(&args[1..]),
        "init" => parse_init(&args[1..]),
        "deploy" => parse_deploy(&args[1..]),
        "snippet" => parse_snippet(&args[1..]),
        "verify" => parse_verify(&args[1..]),
        "import" => parse_import(&args[1..]),
        "goal" => parse_goal(&args[1..]),
        "token" => parse_token(&args[1..]),
        "reading" => parse_reading(&args[1..]),
        "ladder" => parse_ladder(&args[1..]),
        "since" => parse_since_cmd(&args[1..]),
        "mark" => parse_mark(&args[1..]),
        "digest" => parse_digest(&args[1..]),
        "handover" => parse_handover(&args[1..]),
        other => bad("unknown_command", format!("Unknown command `{other}`."), "kokumi describe"),
    }
}

fn parse_moved(rest: &[String]) -> CliCommand {
    let (mut site, mut since, mut all, mut mode, mut budget, mut i) = (None, SinceWindow::Yesterday, false, DisclosureMode::Aggregated, None, 0);
    while i < rest.len() {
        match rest[i].as_str() {
            "-h" | "--help" => return CliCommand::SubcommandHelp { name: "moved" },
            "--all" => { all = true; i += 1; }
            "--raw" => { mode = DisclosureMode::Raw; i += 1; }
            "--site" => match take_val(rest, &mut i, "--site", "kokumi moved --site <name>") { Ok(v) => site = Some(v.into()), Err(e) => return e },
            "--since" => match take_val(rest, &mut i, "--since", "kokumi moved --since yesterday") {
                Ok(v) => match parse_since(v) { Ok(w) => since = w, Err(e) => return e },
                Err(e) => return e,
            },
            "--budget" => match take_budget(rest, &mut i, "kokumi moved --budget 2k") { Ok(b) => budget = Some(b), Err(e) => return e },
            other => return bad("unknown_flag", format!("Unknown flag `{other}` for `moved`."), "kokumi moved --since yesterday"),
        }
    }
    CliCommand::Moved { site, since, all, mode, budget }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::budget::TokenBudget;

    fn s(items: &[&str]) -> Vec<String> { items.iter().map(|v| (*v).to_string()).collect() }

    #[test]
    fn parses_version_subcommand_help_raw_budget_post_and_agents() {
        assert_eq!(parse_args(&s(&["--version"])), CliCommand::Version);
        assert_eq!(parse_args(&s(&["moved", "--help"])), CliCommand::SubcommandHelp { name: "moved" });
        assert_eq!(parse_args(&s(&["post", "why-umami"])), CliCommand::Post { site: None, slug: "why-umami".into() });
        assert_eq!(parse_args(&s(&["agents", "--cited"])), CliCommand::Agents {
            site: None, since: SinceWindow::Days(7), cited: true, by_page: false,
            state: None, meta: false, budget: None, format: crate::domain::cmd_types::CitationsFormat::Json,
        });
        assert_eq!(
            parse_args(&s(&["moved", "--since", "7d", "--all", "--raw", "--budget", "2k"])),
            CliCommand::Moved { site: None, since: SinceWindow::Days(7), all: true, mode: DisclosureMode::Raw, budget: Some(TokenBudget { max_tokens: 2000 }) }
        );
    }
}
