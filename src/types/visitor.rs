use super::component::ComponentEvent;
use super::post::PostRecord;

/// Visitors whose data protection law needs consent for this: EU, EEA and UK. They are counted, never keyed.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Visitor {
    /// The IP is kept, with a key for the device: sha256(salt, ip, user agent), so one IP with two browsers is two visitors.
    Keyed { ip: String, key: String, place: Place },
    Anonymous { country: String },
}

/// What Cloudflare says about the IP, at no cost: no third-party lookup.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Place {
    pub country: String,
    pub region: String,
    pub city: String,
    pub asn: u32,
    pub network: String, // the AS organisation: an ISP, a company, or a cloud
}

/// What the page script sends. The view id is random per page load, held only in the page's memory.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum PageEvent {
    Viewed { view: String, path: String, ref_tag: String, referrer_host: String, screen: String, language: String, device: Option<Device>, post: Option<PostRecord> },
    /// Sent each time the page is hidden; the totals so far, so the server keeps the largest.
    Engaged { view: String, visible_ms: u32, deepest_scroll: u8 },
    /// Component reports since the last batch: deltas, so the server adds them.
    Components { view: String, path: String, events: Vec<ComponentEvent> },
}

/// Phone or computer, as the page saw it: desktop when `(hover:hover) and (pointer:fine)` matches, the same test the
/// page uses to show the text link or the QR (#meduri-pentri). Only this coarse class is kept about the device.
/// None: a page script that sends no class (older scripts), or a value that is neither.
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
