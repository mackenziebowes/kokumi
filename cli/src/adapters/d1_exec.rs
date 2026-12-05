//! `wrangler d1 execute` using the Cloudflare login from setup. The raw token never goes in SQL.
use std::path::Path;

use crate::adapters::wrangler_plan::{find_config_in_dir, fmt_out, run_wrangler};
use crate::domain::wrangler_cfg::{extract_d1_database_name, parse_jsonc};

pub fn d1_execute(sql: &str, local: bool) -> Result<String, String> {
    let path = find_config_in_dir(Path::new("."), None)?;
    let raw = std::fs::read_to_string(&path).map_err(|e| format!("failed to read wrangler config: {e}"))?;
    let val = parse_jsonc(&raw)?;
    let db = extract_d1_database_name(&val).ok_or_else(|| "wrangler config has no d1_databases[0].database_name".to_string())?;
    let cfg = path.to_string_lossy().into_owned();
    let mode = if local { "--local" } else { "--remote" };
    let args = ["d1", "execute", db.as_str(), mode, "--json", "--yes", "--command", sql, "--config", cfg.as_str()];
    fmt_out(run_wrangler(&args)?)
}
