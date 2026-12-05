//! `label=kind:target|kind:target` steps for `kokumi goal add --kind ladder`.
use serde_json::{Value, json};

pub fn steps_body(name: &str, raw_steps: &[String]) -> Result<Value, String> {
    if raw_steps.is_empty() || raw_steps.len() > 8 {
        return Err("a ladder needs 1..=8 --step values".into());
    }
    let mut steps = Vec::new();
    for raw in raw_steps {
        let (label, rest) = raw.split_once('=').ok_or_else(|| format!("step `{raw}` must look like arrived=page:/offers"))?;
        let label = label.trim();
        if label.is_empty() || label.chars().count() > 40 {
            return Err("step label must be 1..=40 characters".into());
        }
        let mut any = Vec::new();
        for part in rest.split('|') {
            any.push(matcher(part.trim())?);
        }
        if any.is_empty() { return Err(format!("step `{label}` has no matchers")); }
        steps.push(json!({"label": label, "any": any}));
    }
    Ok(json!({"name": name, "steps": steps}))
}

fn matcher(raw: &str) -> Result<Value, String> {
    let (kind, target) = raw.split_once(':').ok_or_else(|| format!("matcher `{raw}` needs a kind and a target"))?;
    if target.is_empty() || target.chars().count() > 160 {
        return Err("matcher target must be 1..=160 characters".into());
    }
    Ok(match kind {
        "page" => json!({"kind": "page", "path": target}),
        "page_prefix" => json!({"kind": "page_prefix", "path": target}),
        "component" => json!({"kind": "component", "name": target}),
        "mailto" => json!({"kind": "mailto", "subject": target}),
        "tool" => json!({"kind": "tool", "name": target}),
        "outbound" => {
            let (host, path) = match target.split_once('/') {
                Some((host, path)) => (host, format!("/{path}")),
                None => (target, String::new()),
            };
            if host.is_empty() || host.contains(' ') { return Err("outbound host is required".into()); }
            json!({"kind": "outbound", "host": host, "path": path})
        }
        other => return Err(format!("unknown matcher kind `{other}`")),
    })
}

pub fn outbound_steps(target: &str) -> Vec<String> {
    vec![format!("acted=outbound:{target}")]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_the_hire_ladder_and_an_outbound_host() {
        let body = steps_body("hire", &[
            "arrived=page:/offers".into(),
            "acted=mailto:Outcome inquiry|page_prefix:/offers/".into(),
        ]).unwrap();
        assert_eq!(body["steps"][1]["any"][0]["subject"], "Outcome inquiry");
        let repo = steps_body("gh", &outbound_steps("github.com/mb/cadence")).unwrap();
        assert_eq!(repo["steps"][0]["any"][0]["host"], "github.com");
        assert_eq!(repo["steps"][0]["any"][0]["path"], "/mb/cadence");
    }
}
