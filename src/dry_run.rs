//! Live dry-run contract verification response for non-canonical hosts (zero D1 writes).
use crate::types::PageEvent;

pub fn beacon_report(route: &str, body: &serde_json::Value, event: Option<&PageEvent>) -> serde_json::Value {
    let mut warnings: Vec<String> = Vec::new();
    if route == "/api/hit"
        && let Some(raw_path) = body["path"].as_str()
        && (raw_path.contains('?') || raw_path.contains('#'))
    {
        warnings.push("query string or fragment stripped from path; page_reached goals match canonical path only".into());
    }
    let would_record = match event {
        Some(PageEvent::Viewed { view, path, ref_tag, referrer_host, device, post, campaign, .. }) => {
            serde_json::json!({
                "kind": "viewed",
                "view": view,
                "path": path,
                "ref_tag": ref_tag,
                "referrer_host": referrer_host,
                "device": device.map(|d| d.name()),
                "post": post.as_ref().map(|p| serde_json::json!({
                    "label": p.label.map(|l| l.name()),
                    "published_at": p.published_at,
                    "title": p.title,
                })),
                "campaign": campaign.as_ref().map(|c| serde_json::json!({
                    "link_key": c.link_key,
                    "utm_source": c.utms.utm_source,
                    "utm_medium": c.utms.utm_medium,
                    "utm_campaign": c.utms.utm_campaign,
                })),
            })
        }
        Some(PageEvent::Engaged { view, visible_ms, deepest_scroll }) => serde_json::json!({
            "kind": "engaged",
            "view": view,
            "visible_ms": visible_ms,
            "deepest_scroll": deepest_scroll,
        }),
        Some(PageEvent::Components { view, path, events }) => {
            let names: Vec<&str> = events.iter().map(|e| e.component.as_str()).collect();
            serde_json::json!({
                "kind": "components",
                "view": view,
                "path": path,
                "events_count": events.len(),
                "components": names,
            })
        }
        None => {
            warnings.push("event dropped: missing valid path, view id, or recognized event entries".into());
            serde_json::Value::Null
        }
    };
    serde_json::json!({
        "dry_run": true,
        "route": route,
        "would_record": would_record,
        "warnings": warnings,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::types::{CampaignBeacon, PageEvent, PostLabel, PostRecord};

    #[test]
    fn builds_dry_run_report_with_query_strip_warning() {
        let body = serde_json::json!({ "view": "v1", "path": "/contact?sent=1" });
        let ev = PageEvent::Viewed {
            view: "v1".into(),
            path: "/contact".into(),
            ref_tag: String::new(),
            referrer_host: String::new(),
            screen: "1440x900".into(),
            language: "en-US".into(),
            device: None,
            post: Some(PostRecord { label: Some(PostLabel::Post), published_at: None, title: Some("Hello".into()) }),
            campaign: Some(CampaignBeacon { link_key: "x/launch".into(), utms: Default::default() }),
        };
        let out = beacon_report("/api/hit", &body, Some(&ev));
        assert_eq!(out["dry_run"], true);
        assert_eq!(out["would_record"]["path"], "/contact");
        assert_eq!(out["warnings"].as_array().map(|a| a.len()), Some(1));
    }
}
