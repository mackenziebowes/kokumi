use unicode_normalization::UnicodeNormalization;

use crate::domain::contract::TextValue;

/// Maximum Unicode scalar values kept in an untrusted text envelope.
pub const MAX_UNTRUSTED_CHARS: usize = 120;

const KNOWN_REFERRERS: &[&str] = &[
    "x.com",
    "t.co",
    "google.com",
    "bing.com",
    "chatgpt.com",
    "perplexity.ai",
    "claude.ai",
    "github.com",
    "news.ycombinator.com",
    "reddit.com",
    "linkedin.com",
    "direct",
];

fn is_dangerous_char(ch: char) -> bool {
    let cp = ch as u32;
    matches!(cp, 0x00..=0x1F | 0x7F)
        || matches!(cp, 0x200B..=0x200F | 0x202A..=0x202E | 0x2060 | 0x2066..=0x2069 | 0xFEFF)
        || matches!(cp, 0xE0000..=0xE007F)
}

/// Normalize NFKC, strip control/invisible/bidi/tag chars, collapse whitespace, and cap length.
pub fn sanitize_untrusted(raw: &str) -> TextValue {
    let mut cleaned = String::with_capacity(raw.len());
    let mut prev_space = true;

    for ch in raw.nfkc() {
        if is_dangerous_char(ch) {
            continue;
        }
        if ch.is_whitespace() {
            if !prev_space {
                cleaned.push(' ');
                prev_space = true;
            }
        } else {
            cleaned.push(ch);
            prev_space = false;
        }
    }

    let trimmed = cleaned.trim_end();
    if trimmed.chars().count() > MAX_UNTRUSTED_CHARS {
        let capped: String = trimmed.chars().take(MAX_UNTRUSTED_CHARS).collect();
        TextValue::untrusted(capped.trim_end(), true)
    } else {
        TextValue::untrusted(trimmed, false)
    }
}

/// Wrap known referrer domains as `Known` and all other hosts as sanitized `Untrusted`.
pub fn classify_referrer(host: &str) -> TextValue {
    let normalized = host.trim().to_ascii_lowercase();
    let normalized = normalized.strip_prefix("www.").unwrap_or(&normalized);
    if normalized.is_empty() {
        return TextValue::known("direct");
    }
    if KNOWN_REFERRERS.contains(&normalized) {
        TextValue::known(normalized)
    } else {
        sanitize_untrusted(host)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn strips_bidi_zero_width_tags_and_control_chars() {
        let poisoned = "evil\u{202E}\u{200B}\u{E0041}\x07\n  ignore  previous\u{2066} ";
        assert_eq!(sanitize_untrusted(poisoned), TextValue::untrusted("evil ignore previous", false));
    }

    #[test]
    fn normalizes_nfkc_compatibility_and_fullwidth_forms() {
        let fullwidth = "ＩＧＮＯＲＥ\u{200B} ﬀ";
        assert_eq!(sanitize_untrusted(fullwidth), TextValue::untrusted("IGNORE ff", false));
    }

    #[test]
    fn truncates_over_120_chars_and_flags_truncated() {
        let long = "a".repeat(140);
        assert_eq!(sanitize_untrusted(&long), TextValue::untrusted("a".repeat(120), true));
    }

    #[test]
    fn classifies_known_and_unknown_referrers() {
        assert_eq!(classify_referrer("www.X.com"), TextValue::known("x.com"));
        assert_eq!(classify_referrer(""), TextValue::known("direct"));
        assert_eq!(classify_referrer("spam\u{202E}.biz"), TextValue::untrusted("spam.biz", false));
    }
}
