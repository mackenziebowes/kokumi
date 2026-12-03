use serde_json::{Map, Value};

pub use crate::domain::jsonc::parse_jsonc;

pub fn extract_d1_database_name(val: &Value) -> Option<String> {
    val.get("d1_databases")?.as_array()?.first()?.get("database_name")?.as_str().map(str::trim).filter(|s| !s.is_empty()).map(str::to_string)
}

pub fn extract_main_path(val: &Value) -> Option<String> {
    val.get("main")?.as_str().map(str::trim).filter(|s| !s.is_empty()).map(str::to_string)
}

/// Rewrite a client repo's `wrangler.jsonc` into standalone `wrangler.json` pointing at the staged bundle.
pub fn prepare_staged_config(raw_jsonc: &str) -> Result<(String, Option<String>), String> {
    let mut val = parse_jsonc(raw_jsonc)?;
    let db_name = extract_d1_database_name(&val);
    let obj = val.as_object_mut().ok_or_else(|| "wrangler config must be a JSON object".to_string())?;
    obj.insert("main".into(), Value::String("build/worker/shim.mjs".into()));
    obj.remove("build");
    obj.entry("compatibility_date".to_string()).or_insert_with(|| Value::String("2026-10-01".into()));
    let mut assets = obj.get("assets").and_then(Value::as_object).cloned().unwrap_or_else(Map::new);
    assets.insert("directory".into(), Value::String("assets".into()));
    assets.entry("binding".to_string()).or_insert_with(|| Value::String("ASSETS".into()));
    obj.insert("assets".into(), Value::Object(assets));
    let pretty = serde_json::to_string_pretty(&val).map_err(|e| format!("failed to serialize wrangler.json: {e}"))?;
    Ok((pretty, db_name))
}

fn sanitize_slug(site: &str) -> String {
    let mut out = String::new();
    let mut prev_dash = false;
    for ch in site.trim().to_ascii_lowercase().chars() {
        if ch.is_ascii_alphanumeric() {
            out.push(ch);
            prev_dash = false;
        } else if !prev_dash && !out.is_empty() {
            out.push('-');
            prev_dash = true;
        }
    }
    let trimmed = out.trim_matches('-');
    if trimmed.is_empty() { "site".into() } else { trimmed.into() }
}

/// Render a minimal client-owned `kokumi/wrangler.jsonc` (no `main`, `build`, or `assets` required).
pub fn render_init_config(site: &str) -> String {
    let slug = sanitize_slug(site);
    let worker = format!("kokumi-{slug}");
    format!(
        "{{\n  \"name\": \"{worker}\",\n  \"compatibility_date\": \"2026-10-01\",\n  \"workers_dev\": true,\n  \"preview_urls\": false,\n  \"vars\": {{\n    \"ALLOWED_ORIGINS\": \"https://{slug}.example\",\n    \"CANONICAL_HOST\": \"{slug}.example\"\n  }},\n  // Optional: bind an upstream dynamic Worker in front of Kokumi:\n  // \"services\": [{{ \"binding\": \"UPSTREAM\", \"service\": \"{slug}\" }}],\n  \"d1_databases\": [\n    {{\n      \"binding\": \"DB\",\n      \"database_name\": \"{worker}\",\n      \"database_id\": \"REPLACE_WITH_D1_DATABASE_ID\"\n    }}\n  ]\n}}\n"
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn strips_comments_and_trailing_commas_without_corrupting_urls() {
        let raw = r#"{
          // line comment
          "name": "kokumi-test",
          "vars": { "ALLOWED_ORIGINS": "https://timelessphoto.ca", /* inline */ },
        }"#;
        let (staged, db) = prepare_staged_config(raw).unwrap();
        assert_eq!(db, None);
        let parsed: Value = serde_json::from_str(&staged).unwrap();
        assert_eq!(parsed["vars"]["ALLOWED_ORIGINS"], "https://timelessphoto.ca");
        assert_eq!(parsed["main"], "build/worker/shim.mjs");
        assert_eq!(parsed["assets"], json!({"directory": "assets", "binding": "ASSETS"}));
        assert!(parsed.get("build").is_none());
    }

    #[test]
    fn staged_config_strips_build_and_extracts_d1_and_rendered_init_parses() {
        let raw = r#"{ "name": "k", "build": { "command": "worker-build --release" }, "d1_databases": [{ "binding": "DB", "database_name": "kokumi-tp", "database_id": "abc" }] }"#;
        let (staged, db) = prepare_staged_config(raw).unwrap();
        assert_eq!(db.as_deref(), Some("kokumi-tp"));
        let parsed: Value = serde_json::from_str(&staged).unwrap();
        assert!(parsed.get("build").is_none());
        let init = parse_jsonc(&render_init_config("Timeless Photo")).unwrap();
        assert_eq!(init["name"], "kokumi-timeless-photo");
        assert_eq!(extract_d1_database_name(&init).as_deref(), Some("kokumi-timeless-photo"));
        assert!(extract_main_path(&init).is_none());
    }
}
