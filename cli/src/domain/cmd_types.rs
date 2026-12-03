use crate::domain::budget::{DisclosureMode, TokenBudget};
use crate::domain::digest::DigestSchedule;
use crate::domain::goals::GoalKind;
use crate::domain::import::ImportSource;
use crate::domain::privacy::PrivacyFormat;
use crate::domain::snippet::Platform;
use crate::domain::window::SinceWindow;
use crate::domain::write_opts::WriteOptions;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DescribeFormat {
    Json,
    ReadSkill,
    OnboardingSkill,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CitationsFormat {
    Json,
    Markdown,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum OnboardFormat {
    Json,
    Human,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TokenInput {
    Literal(String),
    EnvVar(String),
}

/// Parsed CLI command variants.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum CliCommand {
    Describe { format: DescribeFormat },
    Health { site: Option<String> },
    Moved { site: Option<String>, since: SinceWindow, all: bool, mode: DisclosureMode, budget: Option<TokenBudget> },
    Post { site: Option<String>, slug: String },
    Agents { site: Option<String>, since: SinceWindow, cited: bool, by_page: bool, state: Option<String>, meta: bool, budget: Option<TokenBudget>, format: CitationsFormat },
    Citations { site: Option<String>, since: SinceWindow, state: Option<String>, meta: bool, budget: Option<TokenBudget>, format: CitationsFormat },
    Campaigns { site: Option<String>, since: SinceWindow, channel: Option<String>, campaign: Option<String>, budget: Option<TokenBudget>, format: CitationsFormat },
    LinkAdd { site: Option<String>, link: String, target: String, utm_source: Option<String>, utm_medium: Option<String>, utm_campaign: Option<String>, utm_content: Option<String>, utm_term: Option<String>, opts: WriteOptions },
    LinkList { site: Option<String>, channel: Option<String>, format: CitationsFormat },
    LinkArchive { site: Option<String>, link: String, opts: WriteOptions },
    Privacy { site: Option<String>, table: bool, format: PrivacyFormat },
    Onboard { site: Option<String>, format: OnboardFormat },
    Init { site: String, url: String, token: TokenInput, write_token: Option<TokenInput>, opts: WriteOptions },
    Deploy { site: Option<String>, config_file: Option<String>, apply_schema: bool, init_config: bool, opts: WriteOptions },
    Snippet { site: Option<String>, platform: Platform, cloudflare_proxied: bool, prod_host: Option<String>, opts: WriteOptions },
    Verify { site: Option<String>, path: Option<String>, opts: WriteOptions },
    Import { site: Option<String>, source: ImportSource, file: String, opts: WriteOptions },
    GoalAdd { site: Option<String>, name: String, kind: GoalKind, target: String, opts: WriteOptions },
    DigestOn { site: Option<String>, schedule: DigestSchedule, opts: WriteOptions },
    Handover { site: Option<String>, opts: WriteOptions },
    SubcommandHelp { name: &'static str },
    Version,
    Help,
    Invalid { code: &'static str, message: String, fix: &'static str },
}
