use crate::domain::import::{ImportRow, ImportSource, norm_day, norm_host, norm_path};

pub(crate) fn parse_json_export(raw: &str) -> Result<Vec<ImportRow>, String> {
    let val: serde_json::Value = serde_json::from_str(raw).map_err(|e| format!("Invalid JSON export: {e}. See SCHEMA-UPDATE.md."))?;
    let arr = val.as_array().or_else(|| val.get("rows").and_then(|v| v.as_array())).ok_or_else(|| {
        "Expected JSON array or {\"rows\": [...]}; see SCHEMA-UPDATE.md for supported schema.".to_string()
    })?;
    let mut out = Vec::new();
    for item in arr {
        let day = item.get("day").or_else(|| item.get("date")).or_else(|| item.get("created_at")).and_then(|v| v.as_str()).and_then(norm_day);
        let path = item.get("path").or_else(|| item.get("url_path")).or_else(|| item.get("page")).and_then(|v| v.as_str());
        let n = item.get("n").or_else(|| item.get("pageviews")).or_else(|| item.get("visitors")).or_else(|| item.get("views")).and_then(|v| v.as_u64()).unwrap_or(0);
        if let (Some(day), Some(p)) = (day, path) && n > 0 {
            let ref_tag = item.get("ref_tag").or_else(|| item.get("utm_source")).and_then(|v| v.as_str()).unwrap_or("").chars().take(64).collect();
            let host = item.get("referrer_host").or_else(|| item.get("referrer_domain")).or_else(|| item.get("referrer")).and_then(|v| v.as_str()).map(norm_host).unwrap_or_default();
            out.push(ImportRow { day, path: norm_path(p), ref_tag, referrer_host: host, n });
        }
    }
    if out.is_empty() { return Err("No valid rows found in JSON export; see SCHEMA-UPDATE.md.".into()); }
    Ok(out)
}

pub(crate) fn parse_csv_export(source: ImportSource, raw: &str) -> Result<Vec<ImportRow>, String> {
    let mut lines = raw.lines().filter(|l| !l.trim().is_empty());
    let header_line = lines.next().ok_or_else(|| "Missing CSV header; see SCHEMA-UPDATE.md.".to_string())?;
    let cols: Vec<String> = header_line.split(',').map(|c| c.trim().trim_matches('"').to_ascii_lowercase()).collect();
    let find = |names: &[&str]| cols.iter().position(|c| names.contains(&c.as_str()));
    let (day_i, path_i, n_i) = (find(&["day", "date", "created_at"]), find(&["path", "url_path", "page", "url"]), find(&["n", "visitors", "pageviews", "views", "count"]));
    let (Some(di), Some(pi), Some(ni)) = (day_i, path_i, n_i) else {
        return Err(format!("Unrecognized {} CSV columns ({}); see SCHEMA-UPDATE.md to adapt parser.", source.name(), cols.join(",")));
    };
    let (host_i, ref_i) = (find(&["referrer_host", "referrer_domain", "referrer_source", "referrer"]), find(&["ref_tag", "utm_source", "ref"]));

    let mut out = Vec::new();
    for line in lines {
        let fields: Vec<&str> = line.split(',').map(|f| f.trim().trim_matches('"')).collect();
        let (Some(day), Some(raw_path)) = (fields.get(di).and_then(|v| norm_day(v)), fields.get(pi).copied()) else { continue };
        let n: u64 = fields.get(ni).and_then(|v| v.parse().ok()).unwrap_or(0);
        if n == 0 { continue; }
        let referrer_host = host_i.and_then(|i| fields.get(i)).map(|v| norm_host(v)).unwrap_or_default();
        let ref_tag: String = ref_i.and_then(|i| fields.get(i)).copied().unwrap_or("").chars().take(64).collect();
        out.push(ImportRow { day, path: norm_path(raw_path), ref_tag, referrer_host, n });
    }
    if out.is_empty() { return Err("CSV parsed 0 valid positive rows; see SCHEMA-UPDATE.md.".into()); }
    Ok(out)
}
