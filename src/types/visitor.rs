use super::campaign::CampaignBeacon;
use super::component::ComponentEvent;
use super::post::PostRecord;

/// Coarse geographic tuple stored strictly in the unlinked daily `geo_hits` table.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Geo {
    pub country: String,
    pub region: String,
    pub city: String,
}

/// Privacy-first visitor context: daily-rotating key, optional opt-in raw IP (default None), and geo.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Visitor {
    pub key: Option<String>,
    pub raw_ip: Option<String>,
    pub geo: Geo,
}

/// What the page script sends. The view id is random per page load, held only in the page's memory.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum PageEvent {
    Viewed {
        view: String,
        path: String,
        ref_tag: String,
        referrer_host: String,
        screen: String,
        language: String,
        device: Option<Device>,
        post: Option<PostRecord>,
        campaign: Option<CampaignBeacon>,
    },
    /// Sent each time the page is hidden; the totals so far, so the server keeps the largest.
    Engaged { view: String, visible_ms: u32, deepest_scroll: u8 },
    /// Component reports since the last batch: deltas, so the server adds them.
    Components { view: String, path: String, events: Vec<ComponentEvent> },
}

/// Phone or computer, as the page saw it: desktop when `(hover:hover) and (pointer:fine)` matches.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Device {
    Phone,
    Desktop,
}
impl Device {
    pub fn parse(v: &serde_json::Value) -> Option<Device> {
        match v.as_str()? {
            "phone" => Some(Device::Phone),
            "desktop" => Some(Device::Desktop),
            _ => None,
        }
    }
    pub fn name(self) -> &'static str {
        match self {
            Device::Phone => "phone",
            Device::Desktop => "desktop",
        }
    }
}

#[cfg(test)]
mod device_tests {
    use super::Device;
    use serde_json::json;

    #[test]
    fn the_two_classes_parse_and_name_back() {
        for d in [Device::Phone, Device::Desktop] {
            assert_eq!(Device::parse(&json!(d.name())), Some(d));
        }
    }

    #[test]
    fn new_and_old_databases_both_get_the_column() {
        let check = "device TEXT CHECK (device IS NULL OR device IN ('phone', 'desktop'))";
        assert!(include_str!("../../schema.sql").contains(check));
        assert!(include_str!("../../migrations/2026-11-28-views-device.sql").contains(&format!("ALTER TABLE views ADD COLUMN {check}")));
    }

    #[test]
    fn anything_else_is_no_class() {
        for v in [json!(null), json!(""), json!("tablet"), json!("Desktop"), json!(1), json!({"a": 1}), json!("desktop; Mozilla/5.0")] {
            assert_eq!(Device::parse(&v), None, "{v}");
        }
    }
}
