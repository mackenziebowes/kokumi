use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum GoalKind {
    PageReached,
    ComponentSubmitted,
    ToolUsed,
}

impl GoalKind {
    pub fn name(self) -> &'static str {
        match self {
            Self::PageReached => "page_reached",
            Self::ComponentSubmitted => "component_submitted",
            Self::ToolUsed => "tool_used",
        }
    }
}

pub fn parse_goal_kind(raw: &str) -> Option<GoalKind> {
    match raw.trim().to_ascii_lowercase().as_str() {
        "page_reached" | "page" => Some(GoalKind::PageReached),
        "component_submitted" | "component" | "submit" => Some(GoalKind::ComponentSubmitted),
        "tool_used" | "tool" => Some(GoalKind::ToolUsed),
        _ => None,
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct GoalDef {
    pub name: String,
    pub kind: GoalKind,
    pub target: String,
}

pub fn validate_goal(name: &str, kind: GoalKind, target: &str) -> Result<GoalDef, &'static str> {
    let n = name.trim();
    if n.is_empty() || n.chars().count() > 80 {
        return Err("goal name must be 1..=80 characters");
    }
    let t = target.trim();
    if t.is_empty() || t.chars().count() > 200 {
        return Err("goal target must be 1..=200 characters");
    }
    if kind == GoalKind::PageReached && !t.starts_with('/') {
        return Err("page_reached goal target must start with `/`");
    }
    Ok(GoalDef { name: n.into(), kind, target: t.into() })
}
