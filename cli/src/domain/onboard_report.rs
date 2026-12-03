use serde::Serialize;

use crate::domain::onboard::{OnboardStage, OnboardStateFile, has_step};
use crate::domain::onboard_next::pick_next;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "state", rename_all = "snake_case")]
pub enum WranglerStatus {
    Authenticated,
    NotLoggedIn,
    Missing { detail: String },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub struct LocalPrereqs {
    pub has_wrangler_config: bool,
    pub has_worker_bundle: bool,
    #[serde(default)]
    pub embedded_worker: bool,
}

impl Default for LocalPrereqs {
    fn default() -> Self {
        Self { has_wrangler_config: true, has_worker_bundle: true, embedded_worker: false }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct ChecklistItem {
    pub step: &'static str,
    pub label: &'static str,
    pub required: bool,
    pub done: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct NextAction {
    pub step: &'static str,
    pub command: String,
    pub human: bool,
    pub reason: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct OnboardReport {
    pub site: String,
    pub configured: bool,
    pub stage: OnboardStage,
    pub complete: bool,
    pub write_token_attached: bool,
    pub wrangler_status: WranglerStatus,
    pub local_prereqs: LocalPrereqs,
    pub checklist: Vec<ChecklistItem>,
    pub next_action: NextAction,
}

fn item(step: &'static str, label: &'static str, required: bool, done: bool) -> ChecklistItem {
    ChecklistItem { step, label, required, done }
}

/// Build a deterministic onboarding checklist and next action for humans or agents.
pub fn build_onboard_report(
    site: &str,
    configured: bool,
    has_write_token: bool,
    state: &OnboardStateFile,
    wrangler: WranglerStatus,
    prereqs: LocalPrereqs,
) -> OnboardReport {
    let init = configured && has_step(state, "init", OnboardStage::Initialized);
    let deploy = has_step(state, "deploy", OnboardStage::Deployed);
    let snippet = has_step(state, "snippet", OnboardStage::SnippetPrinted);
    let verify = has_step(state, "verify", OnboardStage::Verified);
    let handover = has_step(state, "handover", OnboardStage::HandedOver);
    let checklist = vec![
        item("deploy", "Deploy Cloudflare Worker and D1 schema", true, deploy),
        item("init", "Save Worker endpoint and scoped tokens", true, init),
        item("snippet", "Add /visit.js script tag to site", true, snippet),
        item("verify", "Send synthetic hit and confirm view row", true, verify),
        item("import", "Import Umami or Plausible history", false, has_step(state, "import", OnboardStage::Imported)),
        item("goal_add", "Register conversion goals", false, has_step(state, "goal_add", OnboardStage::GoalsAdded)),
        item("digest_on", "Schedule daily or weekly digest", false, has_step(state, "digest_on", OnboardStage::DigestEnabled)),
        item("handover", "Drop write token and verify 403 read-only", true, handover),
    ];
    let next_action = pick_next(configured, [deploy, snippet, verify, handover], &wrangler, prereqs);
    OnboardReport {
        site: site.into(),
        configured,
        stage: state.stage,
        complete: handover,
        write_token_attached: has_write_token,
        wrangler_status: wrangler,
        local_prereqs: prereqs,
        checklist,
        next_action,
    }
}
