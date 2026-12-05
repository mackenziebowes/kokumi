use super::matcher::{Matcher, Step};
#[cfg(test)]
use super::matcher::{Hit, matches};

pub fn steps_value(steps: &[Step]) -> serde_json::Value {
    serde_json::json!(steps.iter().map(|s| serde_json::json!({
        "label": s.label,
        "any": s.any.iter().map(matcher_value).collect::<Vec<_>>(),
    })).collect::<Vec<_>>())
}

fn matcher_value(m: &Matcher) -> serde_json::Value {
    match m {
        Matcher::Page(p) => serde_json::json!({"kind": "page", "path": p}),
        Matcher::PagePrefix(p) => serde_json::json!({"kind": "page_prefix", "path": p}),
        Matcher::Component(n) => serde_json::json!({"kind": "component", "name": n}),
        Matcher::Tool(n) => serde_json::json!({"kind": "tool", "name": n}),
        Matcher::Mailto(s) => serde_json::json!({"kind": "mailto", "subject": s}),
        Matcher::Outbound { host, path_prefix } => serde_json::json!({"kind": "outbound", "host": host, "path": path_prefix}),
    }
}

pub fn parse_ladder(body: &serde_json::Value) -> Result<(String, Vec<Step>), &'static str> {
    let name = body["name"].as_str().map(str::trim).unwrap_or("");
    if name.is_empty() || name.chars().count() > 80 { return Err("ladder name must be 1..=80 characters"); }
    let arr = body["steps"].as_array().ok_or("steps must be a non-empty array")?;
    if arr.is_empty() || arr.len() > 8 { return Err("a ladder needs 1..=8 steps"); }
    let mut steps = Vec::with_capacity(arr.len());
    for step in arr {
        let label = step["label"].as_str().map(str::trim).unwrap_or("");
        if label.is_empty() || label.chars().count() > 40 { return Err("step label must be 1..=40 characters"); }
        let any_v = step["any"].as_array().ok_or("each step needs an any array")?;
        if any_v.is_empty() || any_v.len() > 8 { return Err("each step needs 1..=8 matchers"); }
        let mut any = Vec::new();
        for m in any_v { any.push(parse_matcher(m)?); }
        steps.push(Step { label: label.to_string(), any });
    }
    Ok((name.to_string(), steps))
}

fn parse_matcher(v: &serde_json::Value) -> Result<Matcher, &'static str> {
    let kind = v["kind"].as_str().unwrap_or("");
    let text = |k: &str| v[k].as_str().map(str::trim).unwrap_or("").to_string();
    let non_empty = |s: String, err: &'static str| if s.is_empty() || s.chars().count() > 160 { Err(err) } else { Ok(s) };
    Ok(match kind {
        "page" => Matcher::Page(non_empty(text("path"), "page path must be 1..=160 characters")?),
        "page_prefix" => Matcher::PagePrefix(non_empty(text("path"), "page prefix must be 1..=160 characters")?),
        "component" => Matcher::Component(non_empty(text("name"), "component name must be 1..=160 characters")?),
        "tool" => Matcher::Tool(non_empty(text("name"), "tool name must be 1..=160 characters")?),
        "mailto" => Matcher::Mailto(non_empty(text("subject"), "mailto subject must be 1..=160 characters")?),
        "outbound" => {
            let host = non_empty(text("host"), "outbound host must be 1..=160 characters")?;
            if host.contains('/') || host.contains(' ') { return Err("outbound host cannot contain '/' or spaces"); }
            Matcher::Outbound { host, path_prefix: text("path") }
        }
        _ => return Err("matcher kind must be page, page_prefix, component, outbound, mailto, or tool"),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn outbound_and_mailto_match_without_query_or_address() {
        let hit = Hit {
            visitor: "v".into(), at: 1, day: "2026-12-04".into(), path: "/tools/cadence".into(),
            ref_tag: String::new(), host: String::new(), component: "outbound:github.com/mb/cadence".into(),
            tool: String::new(), hour: "2026-12-04T08".into(),
        };
        assert!(matches(&Matcher::Outbound { host: "github.com".into(), path_prefix: "/mb/cadence".into() }, &hit));
        assert!(!matches(&Matcher::Outbound { host: "github.com.evil".into(), path_prefix: String::new() }, &hit));
        let mail = Hit { component: "mailto:Outcome inquiry".into(), ..hit };
        assert!(matches(&Matcher::Mailto("outcome inquiry".into()), &mail));
    }
}
