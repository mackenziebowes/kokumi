/// Parse a JSON timestamp (epoch seconds, epoch milliseconds, or ISO-8601 UTC) into Unix seconds.
pub fn parse_epoch_secs(val: &serde_json::Value) -> Option<i64> {
    if let Some(n) = val.as_i64() {
        return Some(if n > 10_000_000_000 { n / 1000 } else { n });
    }
    let s = val.as_str()?.trim();
    if let Ok(n) = s.parse::<i64>() {
        return Some(if n > 10_000_000_000 { n / 1000 } else { n });
    }
    parse_iso_utc(s)
}

/// Format a Unix epoch timestamp (seconds) as UTC `YYYY-MM-DD`.
pub fn format_utc_day(epoch_secs: i64) -> String {
    let z = epoch_secs.div_euclid(86_400) + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097) as u64;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = (yoe as i64) + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = y + i64::from(m <= 2);
    format!("{y:04}-{m:02}-{d:02}")
}

/// Add signed days to a UTC `YYYY-MM-DD` string.
pub fn add_days(day: &str, delta: i64) -> Option<String> {
    let secs = parse_day_secs(day)?;
    Some(format_utc_day(secs + delta * 86_400))
}

/// Return inclusive calendar days `[start ..= end_inclusive]`, bounded at 366 days.
pub fn days_between(start: &str, end_inclusive: &str) -> Vec<String> {
    let (Some(mut cur), Some(end)) = (parse_day_secs(start), parse_day_secs(end_inclusive)) else {
        return vec![];
    };
    let mut out = Vec::new();
    while cur <= end && out.len() < 366 {
        out.push(format_utc_day(cur));
        cur += 86_400;
    }
    out
}

fn parse_day_secs(s: &str) -> Option<i64> {
    let b = s.as_bytes();
    if b.len() != 10 || b[4] != b'-' || b[7] != b'-' { return None; }
    let y: i64 = s[0..4].parse().ok()?;
    let m: i64 = s[5..7].parse().ok()?;
    let d: i64 = s[8..10].parse().ok()?;
    Some(days_from_civil(y, m, d)? * 86_400)
}

fn parse_iso_utc(s: &str) -> Option<i64> {
    let b = s.as_bytes();
    if b.len() < 20 || b[4] != b'-' || b[7] != b'-' || b[10] != b'T' || b[13] != b':' || b[16] != b':' {
        return None;
    }
    let y: i64 = s[0..4].parse().ok()?;
    let m: i64 = s[5..7].parse().ok()?;
    let d: i64 = s[8..10].parse().ok()?;
    let hh: i64 = s[11..13].parse().ok()?;
    let mm: i64 = s[14..16].parse().ok()?;
    let ss: i64 = s[17..19].parse().ok()?;
    let days = days_from_civil(y, m, d)?;
    Some(days * 86_400 + hh * 3600 + mm * 60 + ss)
}

fn days_from_civil(y: i64, m: i64, d: i64) -> Option<i64> {
    if !(1..=12).contains(&m) || !(1..=31).contains(&d) { return None; }
    let y = y - i64::from(m <= 2);
    let era = y.div_euclid(400);
    let yoe = y.rem_euclid(400);
    let doy = (153 * (m + if m > 2 { -3 } else { 9 }) + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    Some(era * 146_097 + doe - 719_468)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_timestamps_and_calendar_days() {
        let target = 1_796_054_400; // 2026-11-30T16:00:00Z
        assert_eq!(parse_epoch_secs(&serde_json::json!(target)), Some(target));
        assert_eq!(parse_epoch_secs(&serde_json::json!(target * 1000)), Some(target));
        assert_eq!(parse_epoch_secs(&serde_json::json!("2026-11-30T16:00:00Z")), Some(target));
        assert_eq!(format_utc_day(target), "2026-11-30");
        assert_eq!(add_days("2026-11-30", -1).as_deref(), Some("2026-11-29"));
        assert_eq!(days_between("2026-11-28", "2026-11-30"), vec!["2026-11-28", "2026-11-29", "2026-11-30"]);
    }
}
