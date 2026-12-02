use crate::domain::registry::{ArgSpec, CommandSpec};

fn arg(name: &'static str, description: &'static str, required: bool) -> ArgSpec {
    ArgSpec { name, description, required }
}

fn cmd(name: &'static str, status: &'static str, summary: &'static str, when_to_use: &'static str, output_shape: &'static str, args: Vec<ArgSpec>) -> CommandSpec {
    CommandSpec { name, status, summary, when_to_use, output_shape, args }
}

pub fn read_commands() -> Vec<CommandSpec> {
    vec![
        cmd("describe", "live", "Describe commands, arguments, output contract, and exit codes.", "First run or skill generation.", "SuccessEnvelope<DescribePayload> or skill Markdown", vec![
            arg("--format json|skill|onboarding-skill", "Output JSON, read skill, or onboarding skill.", false),
            arg("--help|-h|--version|-V", "Show help or CLI version.", false),
        ]),
        cmd("health", "live", "Check beacon freshness and API truncation.", "Before trusting daily numbers or on cron.", "SuccessEnvelope<HealthData> (exits 3 on alert)", vec![arg("--site <name>", "Target site key.", false)]),
        cmd("moved", "live", "Show pages that changed significantly vs baseline.", "Daily briefing: what moved since yesterday or 7d.", "SuccessEnvelope<Vec<MovedItem>>", vec![
            arg("--since yesterday|7d|YYYY-MM-DD", "Comparison window.", false),
            arg("--site <name>", "Target site key.", false),
            arg("--all", "Include filtered low-volume rows.", false),
            arg("--raw", "Include sanitized raw ref tags.", false),
            arg("--budget <tokens>", "Trim output to token budget (e.g. 2k).", false),
        ]),
        cmd("post", "live", "Score a post at day 1, 7, and 30 vs median.", "Checking post performance.", "SuccessEnvelope<PostScorecard>", vec![
            arg("<slug>", "Site path or post slug.", true),
            arg("--site <name>", "Target site key.", false),
        ]),
        cmd("agents", "live", "List AI agents reading the site and visits cited back.", "Checking crawler reads and citations.", "SuccessEnvelope<AgentsReport> or CitationsReport", vec![
            arg("--cited", "Include confirmed and likely citations.", false),
            arg("--by-page", "Join per-page retrieval reads with citations via /api/v1/citations.", false),
            arg("--since yesterday|7d|YYYY-MM-DD", "Comparison window.", false),
            arg("--site <name>", "Target site key.", false),
        ]),
        cmd("citations", "live", "Join per-page AI retrieval/training reads with confirmed and likely citations.", "Auditing zero-click absorption vs converting citations.", "SuccessEnvelope<CitationsReport> or Markdown", vec![
            arg("--since yesterday|7d|YYYY-MM-DD", "Lookback window (default 14d).", false),
            arg("--state <citation-state>", "Filter by CitationState.", false),
            arg("--meta", "Include attribution ledger metadata.", false),
            arg("--budget <tokens>", "Trim output to token budget (e.g. 2k).", false),
            arg("--format json|markdown", "Output JSON envelope or sponsor Markdown.", false),
            arg("--site <name>", "Target site key.", false),
        ]),
        cmd("campaigns", "live", "Report /go/<channel>/<slug> edge clicks, preview bots, and 5-field UTM landings.", "Measuring campaign drop-off and dark-social attribution.", "SuccessEnvelope<CampaignsReport> or Markdown", vec![
            arg("--since yesterday|7d|YYYY-MM-DD", "Lookback window (default 14d).", false),
            arg("--channel <ch>", "Filter by channel or utm_source.", false),
            arg("--campaign <c>", "Filter by utm_campaign.", false),
            arg("--budget <tokens>", "Trim output to token budget (e.g. 2k).", false),
            arg("--format json|markdown", "Output JSON envelope or Markdown.", false),
            arg("--site <name>", "Target site key.", false),
        ]),
        cmd("privacy", "live", "Inspect stored and omitted fields from live config.", "Auditing privacy posture or generating privacy-rows.ts.", "SuccessEnvelope<PrivacyResponse> or TS/Markdown", vec![
            arg("--table", "Emit {name, keeps, omits} rows.", false),
            arg("--format json|ts|md", "Output format.", false),
            arg("--site <name>", "Target site key.", false),
        ]),
    ]
}
