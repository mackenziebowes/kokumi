use worker::wasm_bindgen::JsValue;
use worker::*;

use crate::s;

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ImportRow {
    pub day: String,
    pub path: String,
    pub ref_tag: String,
    pub referrer_host: String,
    pub n: i64,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ImportBatch {
    pub source: &'static str,
    pub rows: Vec<ImportRow>,
}

fn valid_day(d: &str) -> bool {
    d.len() == 10
        && d.chars().enumerate().all(|(i, c)| if i == 4 || i == 7 { c == '-' } else { c.is_ascii_digit() })
}

pub fn parse_import(body: &serde_json::Value) -> std::result::Result<ImportBatch, &'static str> {
    let source = match body["source"].as_str().map(str::trim) {
        Some("umami") => "umami",
        Some("plausible") => "plausible",
        _ => return Err("source must be umami or plausible"),
    };
    let Some(arr) = body["rows"].as_array() else {
        return Err("rows must be a JSON array");
    };
    if arr.len() > 500 {
        return Err("batch size exceeds 500 rows");
    }
    let mut rows = Vec::with_capacity(arr.len());
    for r in arr {
        let day = r["day"].as_str().map(str::trim).unwrap_or("");
        if !valid_day(day) {
            return Err("each row day must be YYYY-MM-DD");
        }
        let path = r["path"].as_str().map(str::trim).unwrap_or("");
        if !path.starts_with('/') || path.chars().count() > 200 {
            return Err("each row path must start with / and be <= 200 chars");
        }
        let n = r["n"].as_i64().unwrap_or(0);
        if n <= 0 {
            return Err("each row n must be > 0");
        }
        let ref_tag: String = r["ref_tag"].as_str().unwrap_or("").trim().chars().take(64).collect();
        let referrer_host: String = r["referrer_host"].as_str().unwrap_or("").trim().chars().take(120).collect();
        rows.push(ImportRow { day: day.into(), path: path.into(), ref_tag, referrer_host, n });
    }
    Ok(ImportBatch { source, rows })
}

pub(super) async fn ingest(
    db: &D1Database,
    body: &serde_json::Value,
) -> Result<std::result::Result<serde_json::Value, &'static str>> {
    let batch = match parse_import(body) {
        Ok(b) => b,
        Err(msg) => return Ok(Err(msg)),
    };
    let sql = "INSERT INTO visits (day, path, ref, referrer_host, n) VALUES (?1,?2,?3,?4,?5) \
               ON CONFLICT(day, path, ref, referrer_host) DO UPDATE SET n = n + excluded.n";
    let mut imported = 0usize;
    for r in &batch.rows {
        db.prepare(sql)
            .bind(&[s(&r.day), s(&r.path), s(&r.ref_tag), s(&r.referrer_host), JsValue::from_f64(r.n as f64)])?
            .run()
            .await?;
        imported += 1;
    }
    Ok(Ok(serde_json::json!({ "source": batch.source, "imported": imported })))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_import_batches_and_rejects_bad_rows() {
        let ok = serde_json::json!({
            "source": "umami",
            "rows": [{ "day": "2026-11-29", "path": "/pricing", "referrer_host": "google.com", "n": 12 }]
        });
        let parsed = parse_import(&ok).unwrap();
        assert_eq!(parsed.source, "umami");
        assert_eq!(parsed.rows[0].n, 12);

        let bad_day = serde_json::json!({ "source": "plausible", "rows": [{ "day": "2026/11/29", "path": "/", "n": 1 }] });
        assert!(parse_import(&bad_day).is_err());

        let bad_path = serde_json::json!({ "source": "plausible", "rows": [{ "day": "2026-11-29", "path": "no-slash", "n": 1 }] });
        assert!(parse_import(&bad_path).is_err());

        let too_many: Vec<_> = (0..501).map(|_| serde_json::json!({ "day": "2026-11-29", "path": "/", "n": 1 })).collect();
        assert!(parse_import(&serde_json::json!({ "source": "umami", "rows": too_many })).is_err());
    }
}
