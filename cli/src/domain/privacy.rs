use serde::{Deserialize, Serialize};

/// Output format for `kokumi privacy --table`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PrivacyFormat {
    Json,
    Ts,
    Markdown,
}

/// Live Worker privacy configuration returned by `GET /api/v1/privacy`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PrivacyConfigDto {
    pub raw_ip_opt_in: bool,
}

/// One row of the privacy table, matching `site/src/content/privacy-rows.ts`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PrivacyRow {
    pub name: String,
    pub keeps: String,
    pub omits: String,
}

/// Payload returned by `GET /api/v1/privacy`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PrivacyResponse {
    pub config: PrivacyConfigDto,
    pub rows: Vec<PrivacyRow>,
}

/// Render `privacyRows` as TypeScript matching `site/src/content/privacy-rows.ts`.
pub fn render_privacy_ts(rows: &[PrivacyRow]) -> String {
    let json = serde_json::to_string_pretty(rows).unwrap_or_else(|_| "[]".into());
    format!("export type PrivacyRow = {{ name: string; keeps: string; omits: string }};\n\nexport const privacyRows: PrivacyRow[] = {json};\n")
}

/// Render `privacyRows` as a Markdown table.
pub fn render_privacy_md(rows: &[PrivacyRow]) -> String {
    let mut out = String::from("| Record | Keeps | Omits |\n| --- | --- | --- |\n");
    for r in rows {
        let esc = |s: &str| s.replace('|', "\\|").replace('\n', " ");
        out.push_str(&format!("| {} | {} | {} |\n", esc(&r.name), esc(&r.keeps), esc(&r.omits)));
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn renders_typescript_and_markdown_tables() {
        let rows = vec![PrivacyRow { name: "Edge counts".into(), keeps: "Day, path".into(), omits: "No IP".into() }];
        let ts = render_privacy_ts(&rows);
        assert!(ts.contains("export type PrivacyRow = { name: string; keeps: string; omits: string };"));
        assert!(ts.contains("export const privacyRows: PrivacyRow[] = ["));
        let md = render_privacy_md(&rows);
        assert!(md.contains("| Edge counts | Day, path | No IP |"));
    }
}
