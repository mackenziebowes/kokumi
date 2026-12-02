//! /api/v1/views: one row per page view whose script ran.
use super::one_day_of;
use crate::days::day_before;
use crate::s;
use worker::*;

pub(super) async fn report(db: &D1Database, q: &impl Fn(&str) -> Option<String>) -> Result<Response> {
    // ?day=YYYY-MM-DD gives that one Vancouver day (pagebook's daily pull, #4322); otherwise the last `days` days.
    // At the 5,000-row cap the answer says truncated: true, so a reader does not take a cut for the whole.
    let days: i64 = q("days").and_then(|v| v.parse().ok()).unwrap_or(7).clamp(1, 365);
    let one_day = match one_day_of(q("day")) { Ok(d) => d, Err(bad) => return Ok(bad) };
    let from = if one_day.is_empty() { day_before(days - 1) } else { one_day.clone() };
    let views = db
        .prepare("SELECT * FROM views WHERE (CASE WHEN ?2 = '' THEN day >= ?1 ELSE day = ?2 END) ORDER BY at DESC LIMIT 5000")
        .bind(&[s(&from), s(&one_day)])?.all().await?.results::<serde_json::Value>()?;
    let truncated = views.len() == 5000;
    Response::from_json(&serde_json::json!({ "from": from, "truncated": truncated, "note": "one row per page view whose script ran; daily UTC salted visitor key across all regions, raw IP NULL unless RAW_IP_OPT_IN=true, geo totals unlinked in geo_hits", "views": views }))
}

#[cfg(test)]
mod tests {
    #[test]
    fn views_schema_store_and_note_omit_legacy_eu_and_dead_columns() {
        let schema = include_str!("../../schema.sql");
        let views_ddl = schema
            .split("CREATE TABLE IF NOT EXISTS views (")
            .nth(1)
            .and_then(|s| s.split(");").next())
            .expect("views table in schema.sql");
        for dead in ["region", "city", "asn", "network"] {
            assert!(!views_ddl.contains(dead), "views DDL still contains {dead}");
        }
        for kept in ["ip TEXT", "visitor TEXT", "country TEXT", "device TEXT"] {
            assert!(views_ddl.contains(kept), "views DDL missing {kept}");
        }

        let store = include_str!("../page/store.rs");
        let inserts: Vec<&str> = store.split("INSERT OR IGNORE INTO views (").skip(1).collect();
        assert_eq!(inserts.len(), 2);
        for ins in &inserts {
            let cols = ins.split(')').next().unwrap();
            for dead in ["region", "city", "asn", "network"] {
                assert!(!cols.contains(dead), "views INSERT still contains {dead}");
            }
            for kept in ["ip", "visitor", "country"] {
                assert!(cols.contains(kept), "views INSERT missing {kept}");
            }
        }
        assert!(inserts[0].split(')').next().unwrap().contains("device"));

        let prod = include_str!("views.rs").split("#[cfg(test)]").next().unwrap();
        for stale in ["EU", "EEA", "UK", "sha256(salt, ip, user agent)"] {
            assert!(!prod.contains(stale), "views.rs still has stale claim {stale}");
        }
        assert!(prod.contains("RAW_IP_OPT_IN=true"));
        assert!(prod.contains("geo_hits"));
    }
}
