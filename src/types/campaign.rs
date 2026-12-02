use serde::{Deserialize, Serialize};

#[allow(dead_code)]
pub mod contract {
    include!("../../contracts/generated/campaigns/rust/mod.rs");
}

pub use super::campaign_validate::{
    normalize_segment, normalize_utm_value, parse_allowed_origins, parse_link_key,
    validate_redirect_target,
};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum LinkStatus {
    Active,
    Archived,
}

impl LinkStatus {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Archived => "archived",
        }
    }

    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "active" => Some(Self::Active),
            "archived" => Some(Self::Archived),
            _ => None,
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "kebab-case")]
pub enum RedirectTarget {
    RelativePath { path: String },
    AllowlistedOriginUrl { url: String },
}

impl RedirectTarget {
    pub fn as_str(&self) -> &str {
        match self {
            Self::RelativePath { path } => path,
            Self::AllowlistedOriginUrl { url } => url,
        }
    }

    /// Bare pathname matching `location.pathname` sent by `visit.js`.
    pub fn bare_pathname(&self) -> String {
        let raw = match self {
            Self::RelativePath { path } => path.as_str(),
            Self::AllowlistedOriginUrl { url } => {
                let rest = url.split_once("://").map(|(_, r)| r).unwrap_or("");
                let idx = rest.find(['/', '?', '#']).unwrap_or(rest.len());
                let tail = &rest[idx..];
                if tail.starts_with('/') { tail } else { "/" }
            }
        };
        let path: String = raw.split(['?', '#']).next().unwrap_or("").chars().take(200).collect();
        if path.starts_with('/') { path } else { "/".to_string() }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum RedirectCaller {
    HumanClick,
    LinkPreviewBot,
    VerifiedCrawler,
}

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct UtmTuple {
    pub utm_source: String,
    pub utm_medium: String,
    pub utm_campaign: String,
    pub utm_content: String,
    pub utm_term: String,
}

impl UtmTuple {
    pub fn from_json(v: &serde_json::Value) -> Self {
        let g = |k: &str| normalize_utm_value(v[k].as_str().unwrap_or(""));
        Self {
            utm_source: g("utm_source"),
            utm_medium: g("utm_medium"),
            utm_campaign: g("utm_campaign"),
            utm_content: g("utm_content"),
            utm_term: g("utm_term"),
        }
    }

    pub fn is_empty(&self) -> bool {
        self.utm_source.is_empty()
            && self.utm_medium.is_empty()
            && self.utm_campaign.is_empty()
            && self.utm_content.is_empty()
            && self.utm_term.is_empty()
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct CampaignBeacon {
    pub link_key: String,
    pub utms: UtmTuple,
}

impl CampaignBeacon {
    pub fn from_beacon(v: &serde_json::Value) -> Option<Self> {
        let link_key = v["_k"]
            .as_str()
            .and_then(parse_link_key)
            .map(|(c, s)| format!("{c}/{s}"))
            .unwrap_or_default();
        let utms = UtmTuple::from_json(v);
        if link_key.is_empty() && utms.is_empty() {
            None
        } else {
            Some(Self { link_key, utms })
        }
    }
}
