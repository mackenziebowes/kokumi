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

    #[test]
    fn advances_stages_idempotently() {
        let mut st = OnboardStateFile::new("main", Some("https://a.test".into()));
        assert!(advance_stage(&mut st, OnboardStage::Initialized, "init"));
        assert!(!advance_stage(&mut st, OnboardStage::Initialized, "init"));
        assert!(advance_stage(&mut st, OnboardStage::GoalsAdded, "goal_add"));
        // Earlier step after GoalsAdded keeps monotonic stage while recording step name once.
        assert!(advance_stage(&mut st, OnboardStage::SnippetPrinted, "snippet"));
        assert_eq!(st.stage, OnboardStage::GoalsAdded);
        assert_eq!(st.completed_steps, vec!["init", "goal_add", "snippet"]);
    }
}
