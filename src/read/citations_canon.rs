use serde::{Deserialize, Deserializer};

const AI_ENGINES: &[(&str, &str)] = &[
    ("chatgpt.com", "chatgpt.com"),
    ("chatgpt-com", "chatgpt.com"),
    ("perplexity.ai", "perplexity.ai"),
    ("perplexity-ai", "perplexity.ai"),
    ("claude.ai", "claude.ai"),
    ("claude-ai", "claude.ai"),
    ("copilot.microsoft.com", "copilot.microsoft.com"),
    ("gemini.google.com", "gemini.google.com"),
    ("you.com", "you.com"),
    ("phind.com", "phind.com"),
];

fn de_u64<'de, D: Deserializer<'de>>(d: D) -> Result<u64, D::Error> {
    let v = Option::<serde_json::Value>::deserialize(d)?;
    Ok(match v {
        Some(serde_json::Value::Number(n)) => {
            n.as_u64().or_else(|| n.as_f64().map(|f| f.max(0.0) as u64)).unwrap_or(0)
        }
        _ => 0,
    })
}

#[derive(Clone, Debug, Deserialize)]
pub struct HitAggRow {
    pub day: String,
    pub path: String,
    #[serde(default)]
    pub kind: String,
    #[serde(default)]
    pub audience: String,
    #[serde(default)]
    pub product: String,
    #[serde(default, deserialize_with = "de_u64")]
    pub n: u64,
}

#[derive(Clone, Debug, Deserialize)]
pub struct VisitAggRow {
    pub day: String,
    pub path: String,
    #[serde(rename = "ref", default)]
    pub ref_tag: String,
    #[serde(default)]
    pub referrer_host: String,
    #[serde(default, deserialize_with = "de_u64")]
    pub n: u64,
}

pub fn canonical_page_path(path: &str, kind: &str) -> String {
    let p = path.trim();
    if kind == "llms.txt" || p == "/llms.txt" || p == "/llms.txt/" {
        return "/llms.txt".into();
    }
    let p = if p.len() > 1 { p.trim_end_matches('/') } else { p };
    let is_twin = kind == "twin" || p.ends_with(".md");
    let folded = if is_twin {
        if p == "/index.md" {
            "/"
        } else if let Some(s) = p.strip_suffix("/index.md") {
            if s.is_empty() { "/" } else { s }
        } else if let Some(s) = p.strip_suffix(".md") {
            if s.is_empty() { "/" } else { s }
        } else {
            p
        }
    } else {
        p
    };
    if folded.is_empty() { "/".into() } else { folded.into() }
}

pub fn ai_engine_of(referrer_host: &str, ref_tag: &str) -> Option<&'static str> {
    for raw in [referrer_host, ref_tag] {
        let low = raw.trim().to_ascii_lowercase();
        let norm = low.strip_prefix("www.").unwrap_or(&low);
        if let Some((_, canonical)) = AI_ENGINES.iter().find(|(needle, _)| norm == *needle) {
            return Some(canonical);
        }
    }
    None
}

pub fn prev_day(day: &str) -> Option<String> {
    let (y, rest) = day.split_once('-')?;
    let (m, d) = rest.split_once('-')?;
    let (y, m, d): (i32, u32, u32) = (y.parse().ok()?, m.parse().ok()?, d.parse().ok()?);
    if !(1..=12).contains(&m) || !(1..=31).contains(&d) {
        return None;
    }
    if d > 1 {
        return Some(format!("{y:04}-{m:02}-{:02}", d - 1));
    }
    let (py, pm) = if m > 1 { (y, m - 1) } else { (y - 1, 12) };
    let leap = py % 4 == 0 && (py % 100 != 0 || py % 400 == 0);
    let max_d = match pm {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => if leap { 29 } else { 28 },
        _ => return None,
    };
    Some(format!("{py:04}-{pm:02}-{max_d:02}"))
}
