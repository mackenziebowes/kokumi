//! Byte ranges (RFC 9110 section 14) for static assets. Cloudflare's asset layer answers a `Range` request with the whole file and a
//! 200, and Safari on iOS won't play a video without 206 partial answers, so the Worker cuts the slice itself.

/// What one `Range` header asks of a body of `len` bytes.
#[derive(Debug, PartialEq, Eq)]
pub enum Want {
    /// Send the whole body: no header, a unit other than bytes, several ranges, or a header we can't read.
    Whole,
    /// Send bytes `start..=end` with a 206.
    Part { start: u64, end: u64 },
    /// Nothing in the body matches: 416 with `Content-Range: bytes */len`.
    Unsatisfiable,
}

pub fn want(header: Option<&str>, len: u64) -> Want {
    let Some(spec) = header.and_then(|h| h.trim().strip_prefix("bytes=")) else { return Want::Whole };
    if spec.contains(',') {
        return Want::Whole;
    }
    let Some((a, b)) = spec.trim().split_once('-') else { return Want::Whole };
    let (a, b) = (a.trim(), b.trim());
    if a.is_empty() {
        // bytes=-N: the last N bytes.
        let Ok(n) = b.parse::<u64>() else { return Want::Whole };
        if n == 0 || len == 0 {
            return Want::Unsatisfiable;
        }
        return Want::Part { start: len.saturating_sub(n), end: len - 1 };
    }
    let Ok(start) = a.parse::<u64>() else { return Want::Whole };
    if start >= len {
        return Want::Unsatisfiable;
    }
    let end = if b.is_empty() {
        len - 1
    } else {
        match b.parse::<u64>() {
            Ok(e) if e >= start => e.min(len - 1),
            _ => return Want::Whole,
        }
    };
    Want::Part { start, end }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_closed_range_is_cut() {
        assert_eq!(want(Some("bytes=0-1"), 10), Want::Part { start: 0, end: 1 });
    }
    #[test]
    fn an_open_range_runs_to_the_end() {
        assert_eq!(want(Some("bytes=4-"), 10), Want::Part { start: 4, end: 9 });
    }
    #[test]
    fn a_suffix_range_is_the_last_bytes() {
        assert_eq!(want(Some("bytes=-3"), 10), Want::Part { start: 7, end: 9 });
        assert_eq!(want(Some("bytes=-30"), 10), Want::Part { start: 0, end: 9 });
    }
    #[test]
    fn an_end_past_the_body_stops_at_its_last_byte() {
        assert_eq!(want(Some("bytes=8-99"), 10), Want::Part { start: 8, end: 9 });
    }
    #[test]
    fn a_start_past_the_body_is_unsatisfiable() {
        assert_eq!(want(Some("bytes=10-"), 10), Want::Unsatisfiable);
    }
    #[test]
    fn no_header_several_ranges_or_nonsense_send_the_whole_body() {
        assert_eq!(want(None, 10), Want::Whole);
        assert_eq!(want(Some("bytes=0-1,4-5"), 10), Want::Whole);
        assert_eq!(want(Some("items=0-1"), 10), Want::Whole);
        assert_eq!(want(Some("bytes=5-2"), 10), Want::Whole);
    }
}
