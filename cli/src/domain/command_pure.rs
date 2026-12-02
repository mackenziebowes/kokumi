use crate::domain::command::CliOutput;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::err_out;
use crate::domain::parse::{CliCommand, DescribeFormat};
use crate::domain::registry::describe_payload;
use crate::domain::skill::{render_onboarding_skill, render_read_skill};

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
