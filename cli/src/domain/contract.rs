use serde::{Deserialize, Deserializer, Serialize, Serializer};

pub use crate::domain::envelope::{ErrorEnvelope, OmittedSummary, SuccessEnvelope, WindowMeta};

/// Current JSON output schema version for Kokumi CLI responses.
pub const SCHEMA_VERSION: u32 = 1;

/// Process exit codes defined by the Kokumi CLI contract.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(i32)]
pub enum ExitCode {
    Ok = 0,
    Error = 1,
    BadUsage = 2,
    HealthAlert = 3,
    Auth = 4,
    Limit = 5,
}

/// Open string-literal union for traffic confidence bands.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ConfidenceBand {
    VerifiedAgent,
    ClaimedAgent,
    LikelyPerson,
    Unknown,
    CitedConfirmed,
    CitedLikely,
    Other(String),
}

impl ConfidenceBand {
    pub fn as_str(&self) -> &str {
        match self {
            Self::VerifiedAgent => "verified-agent",
            Self::ClaimedAgent => "claimed-agent",
            Self::LikelyPerson => "likely-person",
            Self::Unknown => "unknown",
            Self::CitedConfirmed => "cited-confirmed",
            Self::CitedLikely => "cited-likely",
            Self::Other(s) => s.as_str(),
        }
    }
}

impl Serialize for ConfidenceBand {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        s.serialize_str(self.as_str())
    }
}

impl<'de> Deserialize<'de> for ConfidenceBand {
    fn deserialize<D: Deserializer<'de>>(d: D) -> Result<Self, D::Error> {
        let raw = String::deserialize(d)?;
        Ok(match raw.as_str() {
            "verified-agent" => Self::VerifiedAgent,
            "claimed-agent" => Self::ClaimedAgent,
            "likely-person" => Self::LikelyPerson,
            "unknown" => Self::Unknown,
            "cited-confirmed" => Self::CitedConfirmed,
            "cited-likely" => Self::CitedLikely,
            _ => Self::Other(raw),
        })
    }
}

/// Discriminated union separating known Kokumi strings from visitor-written text.
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(untagged)]
pub enum TextValue {
    Known { known: String },
    Untrusted { untrusted: String, truncated: bool },
}

impl TextValue {
    pub fn known(value: impl Into<String>) -> Self {
        Self::Known { known: value.into() }
    }

    pub fn untrusted(value: impl Into<String>, truncated: bool) -> Self {
        Self::Untrusted { untrusted: value.into(), truncated }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn text_value_and_band_serialize_expected_shapes() {
        assert_eq!(serde_json::to_value(TextValue::known("x.com")).unwrap(), serde_json::json!({ "known": "x.com" }));
        assert_eq!(serde_json::to_value(TextValue::untrusted("bad.biz", true)).unwrap(), serde_json::json!({ "untrusted": "bad.biz", "truncated": true }));
        assert_eq!(serde_json::to_value(ConfidenceBand::LikelyPerson).unwrap(), serde_json::json!("likely-person"));
        let custom: ConfidenceBand = serde_json::from_str("\"future-band\"").unwrap();
        assert_eq!(custom, ConfidenceBand::Other("future-band".to_string()));
    }
}
