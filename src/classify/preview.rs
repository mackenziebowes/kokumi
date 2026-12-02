use crate::types::RedirectCaller;

const PREVIEW_BOTS: &[&str] = &[
    "twitterbot",
    "slackbot-linkexpanding",
    "slackbot",
    "discordbot",
    "linkedinbot",
    "whatsapp",
    "facebookexternalhit",
];

/// Classify redirect caller so messaging link previewers never inflate human edge clicks.
pub fn classify_redirect_caller(user_agent: Option<&str>, verified_agent: bool) -> RedirectCaller {
    if let Some(ua) = user_agent {
        let lower = ua.to_ascii_lowercase();
        if PREVIEW_BOTS.iter().any(|needle| lower.contains(needle)) {
            return RedirectCaller::LinkPreviewBot;
        }
    }
    if verified_agent {
        RedirectCaller::VerifiedCrawler
    } else {
        RedirectCaller::HumanClick
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn isolates_preview_bots_from_humans_and_verified_crawlers() {
        for ua in [
            "Twitterbot/1.0",
            "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
            "Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
            "LinkedInBot/1.0 (compatible; Mozilla/5.0)",
            "WhatsApp/2.23.20.0 A",
            "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
        ] {
            assert_eq!(classify_redirect_caller(Some(ua), false), RedirectCaller::LinkPreviewBot, "{ua}");
        }
        assert_eq!(classify_redirect_caller(Some("GPTBot/1.0"), true), RedirectCaller::VerifiedCrawler);
        assert_eq!(classify_redirect_caller(Some("Mozilla/5.0 AppleWebKit/537.36"), false), RedirectCaller::HumanClick);
        assert_eq!(classify_redirect_caller(None, false), RedirectCaller::HumanClick);
    }
}
