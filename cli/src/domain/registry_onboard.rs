use crate::domain::registry::{ArgSpec, CommandSpec};

fn arg(name: &'static str, description: &'static str, required: bool) -> ArgSpec {
    ArgSpec { name, description, required }
}

fn cmd(name: &'static str, summary: &'static str, when_to_use: &'static str, output_shape: &'static str, args: Vec<ArgSpec>) -> CommandSpec {
    CommandSpec { name, status: "live", summary, when_to_use, output_shape, args }
}

pub fn onboarding_commands() -> Vec<CommandSpec> {
    vec![
        cmd("init", "Save mode-600 site endpoint and tokens.", "Step 1 of onboarding.", "SuccessEnvelope<InitState>", vec![
            arg("--url <url>", "Worker base URL.", true),
            arg("--token <tok>", "Worker READ_TOKEN secret (`openssl rand -hex 32 && wrangler secret put READ_TOKEN`), not a CF API key.", true),
            arg("--write-token <tok>", "Temporary bootstrap write token.", false),
            arg("--site <name>", "Target site key.", false),
            arg("--dry-run", "Plan without writing config.", false),
            arg("--idempotency-key <key>", "Idempotency key echoed in envelope.", false),
        ]),
        cmd("deploy", "Check wrangler auth and deploy Worker.", "Step 2 of onboarding.", "SuccessEnvelope<DeployState>", vec![
            arg("--config <file>", "Optional wrangler config path.", false),
            arg("--dry-run", "Show wrangler commands only.", false),
        ]),
        cmd("snippet", "Print CMS tracking tag for /visit.js.", "Step 3 of onboarding.", "SuccessEnvelope<SnippetPlan>", vec![
            arg("--platform html|astro|nextjs|wordpress|shopify|squarespace|wix", "Target CMS/framework.", false),
            arg("--external", "Emit cross-origin CORS script tag.", false),
        ]),
        cmd("verify", "Send synthetic beacon and check /api/v1/views.", "Step 4 of onboarding.", "SuccessEnvelope<VerifyState>", vec![
            arg("--path <path>", "Path for synthetic hit.", false),
            arg("--dry-run", "Plan checks without sending.", false),
        ]),
        cmd("import", "Import Umami or Plausible CSV/JSON history.", "Optional step 5 of onboarding.", "SuccessEnvelope<ImportState>", vec![
            arg("<umami|plausible>", "Source analytics format.", true),
            arg("--file <path>", "Export CSV or JSON file.", true),
            arg("--dry-run", "Validate and count batches without uploading.", false),
        ]),
        cmd("goal add", "Create or update a conversion goal.", "Step 6 of onboarding.", "SuccessEnvelope<GoalState>", vec![
            arg("<name>", "Goal name.", true),
            arg("--kind page_reached|component_submitted|tool_used", "Goal kind.", false),
            arg("--target <val>", "Goal path, component, or tool name.", true),
            arg("--dry-run", "Validate goal without writing D1.", false),
        ]),
        cmd("digest on", "Render cron and systemd daily/weekly digest schedules.", "Step 7 of onboarding.", "SuccessEnvelope<DigestPlan>", vec![
            arg("--schedule daily|weekly", "Digest cadence.", false),
        ]),
        cmd("handover", "Drop temporary write token and verify 403 least-privilege.", "Final step 8 of onboarding.", "SuccessEnvelope<HandoverState>", vec![
            arg("--dry-run", "Preview token removal without mutating config.", false),
        ]),
    ]
}
