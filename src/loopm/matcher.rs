//! One ladder step matches if any of its matchers hit. Kinds stay an open union.

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Matcher {
    Page(String),
    PagePrefix(String),
    Component(String),
    Outbound { host: String, path_prefix: String },
    Mailto(String),
    Tool(String),
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Step {
    pub label: String,
    pub any: Vec<Matcher>,
}

#[derive(Clone, Debug)]
pub struct Hit {
    pub visitor: String,
    pub at: i64,
    pub day: String,
    pub path: String,
    pub ref_tag: String,
    pub host: String,
    pub component: String,
    pub tool: String,
    pub hour: String,
}

impl Hit {
    pub fn is_page(&self) -> bool {
        self.component.is_empty() && self.tool.is_empty()
    }
}

pub fn matches(m: &Matcher, hit: &Hit) -> bool {
    match m {
        Matcher::Page(p) => hit.is_page() && hit.path == *p,
        Matcher::PagePrefix(p) => hit.is_page() && hit.path.starts_with(p.as_str()),
        Matcher::Component(n) => hit.component == *n,
        Matcher::Tool(n) => hit.tool == *n,
        Matcher::Mailto(subject) => hit.component.eq_ignore_ascii_case(&format!("mailto:{subject}")),
        Matcher::Outbound { host, path_prefix } => outbound_hit(&hit.component, host, path_prefix),
    }
}

fn outbound_hit(component: &str, host: &str, path_prefix: &str) -> bool {
    let Some(rest) = component.strip_prefix("outbound:") else { return false };
    if host.is_empty() || !rest.starts_with(host) { return false; }
    let path = &rest[host.len()..];
    if !(path.is_empty() || path.starts_with('/')) { return false; }
    path_prefix.is_empty() || path.starts_with(path_prefix)
}

