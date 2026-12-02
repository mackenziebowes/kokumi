use serde::Serialize;

use crate::types::{LinkStatus, UtmTuple, normalize_segment, validate_redirect_target};

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct CampaignLinkOut {
    pub channel: String,
    pub slug: String,
    pub target_path: String,
    pub utm_source: String,
    pub utm_medium: String,
    pub utm_campaign: String,
    pub utm_content: String,
    pub utm_term: String,
    pub status: LinkStatus,
    pub created_at: i64,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum CampaignWriteCmd {
    Upsert {
        channel: String,
        slug: String,
        target_path: String,
        utms: UtmTuple,
        status: LinkStatus,
    },
    Archive {
        channel: String,
        slug: String,
    },
}

pub fn parse_campaign_write(
    body: &serde_json::Value,
    allowed_origins: &[&str],
) -> Result<CampaignWriteCmd, &'static str> {
    let channel = body["channel"]
        .as_str()
        .and_then(normalize_segment)
        .ok_or("channel must be 1..=40 chars [a-z0-9_-]")?;
    let slug = body["slug"]
        .as_str()
        .and_then(normalize_segment)
        .ok_or("slug must be 1..=40 chars [a-z0-9_-]")?;
    let status = match body["status"].as_str().map(str::trim).filter(|s| !s.is_empty()) {
        Some(raw) => LinkStatus::parse(raw).ok_or("status must be active or archived")?,
        None => LinkStatus::Active,
    };
    let raw_target = body["target_path"].as_str().map(str::trim).filter(|s| !s.is_empty());
    if status == LinkStatus::Archived && raw_target.is_none() {
        return Ok(CampaignWriteCmd::Archive { channel, slug });
    }
    let raw = raw_target.ok_or("target_path is required")?;
    let target = validate_redirect_target(raw, allowed_origins)?;
    let utms = UtmTuple::from_json(body);
    Ok(CampaignWriteCmd::Upsert {
        channel,
        slug,
        target_path: target.as_str().to_string(),
        utms,
        status,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_upsert_archive_and_rejects_bad_targets() {
        let allowed = ["https://mackenziebowes.com"];
        let ok = serde_json::json!({
            "channel": "X", "slug": "Launch", "target_path": "/posts/launch?a=1#top",
            "utm_source": "X", "utm_medium": "Social", "utm_campaign": "Dec Launch"
        });
        assert!(matches!(
            parse_campaign_write(&ok, &allowed),
            Ok(CampaignWriteCmd::Upsert { channel, slug, status: LinkStatus::Active, .. })
                if channel == "x" && slug == "launch"
        ));

        let arch = serde_json::json!({ "channel": "x", "slug": "launch", "status": "archived" });
        assert_eq!(
            parse_campaign_write(&arch, &allowed),
            Ok(CampaignWriteCmd::Archive { channel: "x".into(), slug: "launch".into() })
        );

        for bad in [
            serde_json::json!({ "channel": "x/y", "slug": "a", "target_path": "/p" }),
            serde_json::json!({ "channel": "x", "slug": "a", "target_path": "//evil.com" }),
            serde_json::json!({ "channel": "x", "slug": "a", "target_path": "https://evil.com/p" }),
            serde_json::json!({ "channel": "x", "slug": "a", "target_path": "/p", "status": "deleted" }),
        ] {
            assert!(parse_campaign_write(&bad, &allowed).is_err(), "{bad}");
        }
    }
}
