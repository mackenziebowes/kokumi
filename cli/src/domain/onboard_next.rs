use crate::domain::onboard_report::{LocalPrereqs, NextAction, OnboardReport, WranglerStatus};

pub fn pick_next(
    configured: bool,
    done: [bool; 4],
    wrangler: &WranglerStatus,
    prereqs: LocalPrereqs,
) -> NextAction {
    if !done[0] {
        if !prereqs.has_wrangler_config {
            return NextAction {
                step: "deploy",
                command: "kokumi deploy --init-config".into(),
                human: true,
                reason: "Create kokumi/wrangler.jsonc and set your D1 database_id before deploying.".into(),
            };
        }
        return match wrangler {
            WranglerStatus::Missing { .. } => NextAction {
                step: "deploy",
                command: "bun add -g wrangler && bunx wrangler login".into(),
                human: true,
                reason: "Install Wrangler and authenticate with Cloudflare.".into(),
            },
            WranglerStatus::NotLoggedIn => NextAction {
                step: "deploy",
                command: "bunx wrangler login".into(),
                human: true,
                reason: "Authenticate Wrangler with Cloudflare before deploying.".into(),
            },
            WranglerStatus::Authenticated => NextAction {
                step: "deploy",
                command: "kokumi deploy --dry-run".into(),
                human: false,
                reason: "Preview Wrangler deployment, then run `kokumi deploy` to get your Worker URL.".into(),
            },
        };
    }
    if !configured {
        return NextAction {
            step: "init",
            command: "kokumi init --url https://<worker-host> --token-env KOKUMI_READ_TOKEN".into(),
            human: true,
            reason: "Save your deployed Worker URL and token in local mode-600 config.".into(),
        };
    }
    if !done[1] {
        return NextAction {
            step: "snippet",
            command: "kokumi snippet --platform html".into(),
            human: false,
            reason: "Generate the /visit.js tag for your site.".into(),
        };
    }
    if !done[2] {
        return NextAction {
            step: "verify",
            command: "kokumi verify".into(),
            human: false,
            reason: "Send a synthetic hit and confirm it in /api/v1/views.".into(),
        };
    }
    if !done[3] {
        return NextAction {
            step: "handover",
            command: "kokumi handover --dry-run".into(),
            human: false,
            reason: "Run optional import/goal/digest now, then finish with `kokumi handover`.".into(),
        };
    }
    NextAction {
        step: "complete",
        command: "kokumi health".into(),
        human: false,
        reason: "Complete; run `kokumi describe --format skill` for daily read queries.".into(),
    }
}

/// Render a human-readable onboarding checklist for interactive terminal use.
pub fn render_onboard_human(report: &OnboardReport) -> String {
    let wrangler = match &report.wrangler_status {
        WranglerStatus::Authenticated => "authenticated".to_string(),
        WranglerStatus::NotLoggedIn => "not logged in".to_string(),
        WranglerStatus::Missing { detail } => format!("missing ({detail})"),
    };
    let cfg_label = if report.local_prereqs.has_wrangler_config { "present" } else { "missing" };
    let wasm_label = if report.local_prereqs.embedded_worker {
        "embedded"
    } else if report.local_prereqs.has_worker_bundle {
        "ready"
    } else {
        "needs worker-build"
    };

    let mut out = format!(
        "Kokumi onboarding ({})\nStage: {:?} | Wrangler: {wrangler} | wrangler.jsonc: {cfg_label} | Worker bundle: {wasm_label}\n\nChecklist:\n",
        report.site, report.stage
    );
    for item in &report.checklist {
        let mark = if item.done { "x" } else { " " };
        let req = if item.required { "" } else { " (optional)" };
        out.push_str(&format!("  [{mark}] {}: {}{req}\n", item.step, item.label));
    }
    out.push_str(&format!(
        "\nNext ({}): {}\nWhy: {}\n",
        if report.next_action.human { "human" } else { "agent" },
        report.next_action.command,
        report.next_action.reason
    ));
    out
}
