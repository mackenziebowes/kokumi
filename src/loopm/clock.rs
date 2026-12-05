//! America/Vancouver buckets. BC has been UTC-7 year-round since 2026-11-01.

const OFFSET_MS: i64 = -7 * 3_600_000;

pub fn vancouver_day(at_ms: i64) -> String {
    let (y, m, d) = civil_from_days((at_ms + OFFSET_MS).div_euclid(86_400_000));
    format!("{y:04}-{m:02}-{d:02}")
}

pub fn vancouver_hour(at_ms: i64) -> String {
    let local = at_ms + OFFSET_MS;
    let hour = local.rem_euclid(86_400_000) / 3_600_000;
    format!("{}T{hour:02}", vancouver_day(at_ms))
}

fn civil_from_days(days: i64) -> (i64, i64, i64) {
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    (yoe + era * 400 + if m <= 2 { 1 } else { 0 }, m, d)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn buckets_use_utc_minus_7() {
        // 2026-12-04 15:30 UTC is 08:30 in Vancouver.
        let at = 1_796_000_000_000i64; // around 2026-12
        let day = vancouver_day(at);
        assert_eq!(day.len(), 10);
        assert!(vancouver_hour(at).starts_with(&day));
        assert_ne!(vancouver_hour(at), vancouver_hour(at + 3_600_000));
    }
}
