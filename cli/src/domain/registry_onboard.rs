use crate::domain::registry::{ArgSpec, CommandSpec};

fn arg(name: &'static str, description: &'static str, required: bool) -> ArgSpec {
    ArgSpec { name, description, required }
}

fn cmd(name: &'static str, summary: &'static str, when_to_use: &'static str, output_shape: &'static str, args: Vec<ArgSpec>) -> CommandSpec {
    CommandSpec { name, status: "live", summary, when_to_use, output_shape, args }
}

pub fn onboarding_commands() -> Vec<CommandSpec> {
    vec![
        cmd("onboard", "Check onboarding stage, wrangler readiness, and next step.", "Start or resume onboarding.", "SuccessEnvelope<OnboardReport>", vec![
            arg("--site <name>", "Target site key.", false),
            arg("--format json|human", "JSON envelope or terminal checklist.", false),
        ]),
        cmd("init", "Save mode-600 site endpoint and tokens.", "Onboarding step 1.", "SuccessEnvelope<InitState>", vec![
            arg("--url <url>", "Worker base URL (https or localhost).", true),
            arg("--token <tok>", "Worker READ_TOKEN literal (or --token-env).", false),
            arg("--token-env <var>", "Env var for READ_TOKEN.", false),
            arg("--write-token <tok>", "Temporary bootstrap write token.", false),
            arg("--write-token-env <var>", "Env var for WRITE_TOKEN.", false),
            arg("--site <name>", "Target site key.", false),
            arg("--dry-run", "Plan without writing config.", false),
            arg("--idempotency-key <key>", "Idempotency key.", false),
        ]),
        cmd("deploy", "Check wrangler auth and deploy Worker.", "Step 2.", "SuccessEnvelope<DeployState>", vec![
            arg("--config <file>", "Wrangler config path.", false),
            arg("--apply-schema", "Apply embedded schema.sql first.", false),
            arg("--init-config", "Write kokumi/wrangler.jsonc.", false),
            arg("--dry-run", "Show planned commands only.", false),
        ]),
        cmd("snippet", "Print CMS tracking tag for /visit.js.", "Step 3 of onboarding.", "SuccessEnvelope<SnippetPlan>", vec![
            arg("--platform html|astro|nextjs|wordpress|shopify|squarespace|wix", "Target CMS/framework.", false),
            arg("--external", "Emit cross-origin CORS tag.", false),
            arg("--prod-host <host>", "Guard tag to prod hostname.", false),
        ]),
        cmd("verify", "Send synthetic beacon and check /api/v1/views.", "Step 4 of onboarding.", "SuccessEnvelope<VerifyState>", vec![
            arg("--path <path>", "Path for synthetic hit.", false),
            arg("--dry-run", "Plan checks without sending.", false),
        ]),
        cmd("import", "Import Umami or Plausible CSV/JSON history.", "Optional step 5.", "SuccessEnvelope<ImportState>", vec![
            arg("<umami|plausible>", "Source analytics format.", true),
            arg("--file <path>", "Export CSV or JSON file.", true),
            arg("--dry-run", "Validate and count batches only.", false),
        ]),
        cmd("goal add", "Create or update a goal.", "Step 6.", "SuccessEnvelope<GoalState>", vec![
            arg("<name>", "Goal name.", true),
            arg("--kind page_reached|component_submitted|tool_used|ladder|outbound", "Kind.", false),
            arg("--target <val>", "Path, name, or host.", false),
            arg("--step <spec>", "Ladder step.", false),
            arg("--dry-run", "Validate without writing D1.", false),
        ]),
        cmd("digest on", "Render cron and systemd digest schedules.", "Step 7 of onboarding.", "SuccessEnvelope<DigestPlan>", vec![
            arg("--schedule daily|weekly", "Digest cadence.", false),
        ]),
        cmd("handover", "Drop write token and verify 403 least-privilege.", "Final step 8.", "SuccessEnvelope<HandoverState>", vec![
            arg("--dry-run", "Preview without mutating config.", false),
        ]),
        cmd("link add", "Create or update a /go/<channel>/<slug> link.", "Minting campaign links.", "SuccessEnvelope<CampaignLinkState>", vec![
            arg("<channel>/<slug>", "Link segments.", true),
            arg("--target <path>", "Path or allowlisted URL.", true),
            arg("--utm-*", "Optional UTM fields (<= 40 chars).", false),
            arg("--dry-run", "Preview without writing D1.", false),
            arg("--idempotency-key <key>", "Idempotency key.", false),
        ]),
        cmd("link list", "List registered /go/<channel>/<slug> links.", "Auditing campaign links.", "SuccessEnvelope<LinksList> or Markdown", vec![
            arg("--channel <ch>", "Filter by channel.", false),
            arg("--format json|markdown", "Output format.", false),
        ]),
        cmd("link archive", "Archive a /go/<channel>/<slug> link.", "Retiring an old link.", "SuccessEnvelope<CampaignLinkState>", vec![
            arg("<channel>/<slug>", "Link to archive.", true),
            arg("--dry-run", "Preview archive.", false),
            arg("--idempotency-key <key>", "Idempotency key.", false),
        ]),
    ]
}
