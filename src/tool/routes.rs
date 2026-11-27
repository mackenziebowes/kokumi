//! Which routes are tools: one entry per tool, with its binding and its rows' name.

/// One route, the binding that serves it and the name its rows carry. A new tool is a new entry and a binding.
pub(super) struct Tool {
    pub(super) route: &'static str,
    pub(super) binding: &'static str,
    pub(super) name: &'static str,
}

pub(super) const TOOLS: &[Tool] = &[
    Tool { route: "/api/php-check", binding: "PHP_CHECK", name: "php-check" },
    // personal-site's ladder (tools/deploy/ladder/), served by the personal-site-projects Worker.
    Tool { route: "/api/ladder", binding: "PROJECTS", name: "ladder" },
];

pub fn route_of(path: &str) -> Option<usize> {
    TOOLS.iter().position(|t| t.route == path)
}
