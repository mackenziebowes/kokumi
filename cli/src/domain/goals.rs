use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum GoalKind {
    PageReached,
    ComponentSubmitted,
    ToolUsed,
    Ladder,
    Outbound,
}

impl GoalKind {
    pub fn name(self) -> &'static str {
        match self {
            Self::PageReached => "page_reached",
            Self::ComponentSubmitted => "component_submitted",
            Self::ToolUsed => "tool_used",
            Self::Ladder => "ladder",
            Self::Outbound => "outbound_clicked",
        }
    }
}

pub fn parse_goal_kind(raw: &str) -> Option<GoalKind> {
    match raw.trim().to_ascii_lowercase().as_str() {
        "page_reached" | "page" => Some(GoalKind::PageReached),
        "component_submitted" | "component" | "submit" => Some(GoalKind::ComponentSubmitted),
        "tool_used" | "tool" => Some(GoalKind::ToolUsed),
        "ladder" => Some(GoalKind::Ladder),
        "outbound" | "outbound_clicked" => Some(GoalKind::Outbound),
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
    if kind == GoalKind::PageReached {
        if !t.starts_with('/') || t.starts_with("//") {
            return Err("page_reached goal target must start with `/` (never `//`)");
        }
        if t.contains('?') || t.contains('#') {
            return Err("page_reached targets cannot contain `?` or `#` because /api/hit strips query strings; use a dedicated path like /contact/thanks, component_submitted, or x-kokumi-goal");
        }
    }
    Ok(GoalDef { name: n.into(), kind, target: t.into() })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_page_reached_against_query_and_fragment() {
        assert!(validate_goal("c", GoalKind::PageReached, "/contact/thanks").is_ok());
        assert!(validate_goal("c", GoalKind::PageReached, "/contact?sent=1").is_err());
        assert!(validate_goal("c", GoalKind::PageReached, "/contact#thanks").is_err());
        assert!(validate_goal("c", GoalKind::PageReached, "//evil.com").is_err());
        assert!(validate_goal("c", GoalKind::ComponentSubmitted, "contact_form").is_ok());
    }
}
