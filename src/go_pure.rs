use crate::types::{RedirectCaller, RedirectTarget, normalize_segment};

pub fn parse_go_segments(path: &str) -> Option<(String, String)> {
    let rest = path.strip_prefix("/go/")?;
    let (ch, slug) = rest.split_once('/')?;
    if slug.contains('/') {
        return None;
    }
    Some((normalize_segment(ch)?, normalize_segment(slug)?))
}

pub fn build_redirect_location(target: &RedirectTarget, channel: &str, slug: &str) -> String {
    let raw = target.as_str();
    let (before_hash, hash) = match raw.find('#') {
        Some(idx) => (&raw[..idx], &raw[idx..]),
        None => (raw, ""),
    };
    let sep = if before_hash.ends_with('?') || before_hash.ends_with('&') {
        ""
    } else if before_hash.contains('?') {
        "&"
    } else {
        "?"
    };
    format!("{before_hash}{sep}_k={channel}/{slug}{hash}")
}

pub fn bucket_deltas(c: RedirectCaller) -> (i64, i64) {
    match c {
        RedirectCaller::HumanClick => (1, 0),
        RedirectCaller::LinkPreviewBot => (0, 1),
        RedirectCaller::VerifiedCrawler => (0, 0),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn builds_location_preserving_query_and_hash() {
        let r1 = RedirectTarget::RelativePath { path: "/posts/launch".into() };
        assert_eq!(build_redirect_location(&r1, "x", "launch"), "/posts/launch?_k=x/launch");

        let r2 = RedirectTarget::RelativePath { path: "/posts/launch?tab=1#top".into() };
        assert_eq!(build_redirect_location(&r2, "x", "launch"), "/posts/launch?tab=1&_k=x/launch#top");

        let r3 = RedirectTarget::RelativePath { path: "/posts/launch#sec".into() };
        assert_eq!(build_redirect_location(&r3, "nl", "issue-4"), "/posts/launch?_k=nl/issue-4#sec");

        let r4 = RedirectTarget::AllowlistedOriginUrl { url: "https://mackenziebowes.com/devlog?v=2#bot".into() };
        assert_eq!(build_redirect_location(&r4, "gh", "readme"), "https://mackenziebowes.com/devlog?v=2&_k=gh/readme#bot");
    }

    #[test]
    fn parses_two_segment_go_paths_and_isolates_buckets() {
        assert_eq!(parse_go_segments("/go/X/Launch-1"), Some(("x".into(), "launch-1".into())));
        assert_eq!(parse_go_segments("/go/x"), None);
        assert_eq!(parse_go_segments("/go/x/a/b"), None);
        assert_eq!(parse_go_segments("/posts/go/x/y"), None);
        assert_eq!(bucket_deltas(RedirectCaller::HumanClick), (1, 0));
        assert_eq!(bucket_deltas(RedirectCaller::LinkPreviewBot), (0, 1));
        assert_eq!(bucket_deltas(RedirectCaller::VerifiedCrawler), (0, 0));
    }
}
