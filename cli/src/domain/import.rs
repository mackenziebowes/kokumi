use serde::{Deserialize, Serialize};

use crate::domain::import_parse::{parse_csv_export, parse_json_export};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ImportSource {
    Umami,
    Plausible,
}

impl ImportSource {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "umami" => Some(Self::Umami),
            "plausible" => Some(Self::Plausible),
            _ => None,
        }
    }

    pub fn name(self) -> &'static str {
        match self {
            Self::Umami => "umami",
            Self::Plausible => "plausible",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ImportRow {
    pub day: String,
    pub path: String,
    pub ref_tag: String,
    pub referrer_host: String,
    pub n: u64,
}

pub fn chunk_rows(rows: &[ImportRow]) -> Vec<Vec<ImportRow>> {
    rows.chunks(500).map(|c| c.to_vec()).collect()
}

pub fn parse_export(source: ImportSource, raw: &str) -> Result<Vec<ImportRow>, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("Export input is empty. See SCHEMA-UPDATE.md for expected export fields.".into());
    }
    if trimmed.starts_with('[') || trimmed.starts_with('{') {
        parse_json_export(trimmed)
    } else {
        parse_csv_export(source, trimmed)
    }
}

pub fn parse_umami(raw: &str) -> Result<Vec<ImportRow>, String> { parse_export(ImportSource::Umami, raw) }
pub fn parse_plausible(raw: &str) -> Result<Vec<ImportRow>, String> { parse_export(ImportSource::Plausible, raw) }

pub(crate) fn norm_day(raw: &str) -> Option<String> {
    let d = raw.trim().get(0..10)?;
    let ok = d.len() == 10 && d.chars().enumerate().all(|(i, c)| if i == 4 || i == 7 { c == '-' } else { c.is_ascii_digit() });
    ok.then(|| d.to_string())
}

pub(crate) fn norm_path(raw: &str) -> String {
    let p = raw.trim().split(['?', '#']).next().unwrap_or("");
    let with_slash = if p.starts_with('/') { p.to_string() } else { format!("/{p}") };
    with_slash.chars().take(200).collect()
}

pub(crate) fn norm_host(raw: &str) -> String {
    let low = raw.trim().to_ascii_lowercase();
    let no_proto = low.strip_prefix("https://").or_else(|| low.strip_prefix("http://")).unwrap_or(&low);
    let host = no_proto.split('/').next().unwrap_or("");
    host.strip_prefix("www.").unwrap_or(host).chars().take(120).collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_umami_json_and_plausible_csv_and_flags_drift() {
        let umami = r#"[{"created_at":"2026-11-28T10:00:00Z","url_path":"blog/hi?ref=x","referrer_domain":"www.google.com","pageviews":14}]"#;
        let urows = parse_umami(umami).unwrap();
        assert_eq!(urows[0], ImportRow { day: "2026-11-28".into(), path: "/blog/hi".into(), ref_tag: "".into(), referrer_host: "google.com".into(), n: 14 });

        let plausible = "date,page,referrer_source,visitors\n2026-11-29,/pricing,https://news.ycombinator.com/item?id=1,9\n";
        let prows = parse_plausible(plausible).unwrap();
        assert_eq!(prows[0].referrer_host, "news.ycombinator.com");
        assert_eq!(prows[0].n, 9);

        let err = parse_plausible("foo,bar\n1,2\n").unwrap_err();
        assert!(err.contains("SCHEMA-UPDATE.md"));
    }
}
