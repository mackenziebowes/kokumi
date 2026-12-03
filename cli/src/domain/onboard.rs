use serde::{Deserialize, Serialize};

/// Persistent, resumable, privilege-shedding onboarding stages.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize, Default)]
#[serde(rename_all = "snake_case")]
pub enum OnboardStage {
    #[default]
    Uninitialized,
    Initialized,
    Deployed,
    SnippetPrinted,
    Verified,
    Imported,
    GoalsAdded,
    DigestEnabled,
    HandedOver,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct OnboardStateFile {
    pub site: String,
    #[serde(default)]
    pub domain: Option<String>,
    pub stage: OnboardStage,
    #[serde(default)]
    pub completed_steps: Vec<String>,
}

impl OnboardStateFile {
    pub fn new(site: impl Into<String>, domain: Option<String>) -> Self {
        Self { site: site.into(), domain, stage: OnboardStage::Uninitialized, completed_steps: vec![] }
    }
}

pub(crate) fn has_step(state: &OnboardStateFile, step: &str, min_stage: OnboardStage) -> bool {
    state.stage >= min_stage || state.completed_steps.iter().any(|s| s == step)
}

/// Idempotently advance onboarding stage; returns `true` when state changed.
pub fn advance_stage(state: &mut OnboardStateFile, target: OnboardStage, step_name: &str) -> bool {
    let mut changed = false;
    if state.stage < target {
        state.stage = target;
        changed = true;
    }
    if !state.completed_steps.iter().any(|s| s == step_name) {
        state.completed_steps.push(step_name.to_string());
        changed = true;
    }
    changed
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::domain::onboard_report::{LocalPrereqs, WranglerStatus, build_onboard_report};

    #[test]
    fn advances_stages_idempotently() {
        let mut st = OnboardStateFile::new("main", Some("https://a.test".into()));
        assert!(advance_stage(&mut st, OnboardStage::Initialized, "init"));
        assert!(!advance_stage(&mut st, OnboardStage::Initialized, "init"));
        assert!(advance_stage(&mut st, OnboardStage::GoalsAdded, "goal_add"));
        assert!(advance_stage(&mut st, OnboardStage::SnippetPrinted, "snippet"));
        assert_eq!(st.stage, OnboardStage::GoalsAdded);
        assert_eq!(st.completed_steps, vec!["init", "goal_add", "snippet"]);
    }

    #[test]
    fn builds_report_for_missing_wrangler_cfg_deploy_before_init_midflow_and_complete() {
        let empty = OnboardStateFile::new("main", None);
        let no_cfg = LocalPrereqs { has_wrangler_config: false, has_worker_bundle: false, embedded_worker: false };
        let r0 = build_onboard_report("main", false, false, &empty, WranglerStatus::NotLoggedIn, no_cfg);
        assert_eq!(r0.next_action.command, "kokumi deploy --init-config");

        let ok_prereqs = LocalPrereqs::default();
        let r_login = build_onboard_report("main", false, false, &empty, WranglerStatus::NotLoggedIn, ok_prereqs);
        assert_eq!(r_login.next_action.command, "bunx wrangler login");

        let mut st = empty;
        advance_stage(&mut st, OnboardStage::Deployed, "deploy");
        let r_init = build_onboard_report("main", false, false, &st, WranglerStatus::Authenticated, ok_prereqs);
        assert_eq!(r_init.next_action.step, "init");

        advance_stage(&mut st, OnboardStage::Initialized, "init");
        let r_snip = build_onboard_report("main", true, true, &st, WranglerStatus::Authenticated, ok_prereqs);
        assert_eq!(r_snip.next_action.step, "snippet");

        advance_stage(&mut st, OnboardStage::HandedOver, "handover");
        let r_done = build_onboard_report("main", true, false, &st, WranglerStatus::Authenticated, ok_prereqs);
        assert!(r_done.complete && r_done.next_action.step == "complete");
    }
}
