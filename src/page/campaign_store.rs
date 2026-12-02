use serde::Deserialize;
use worker::*;

use crate::types::{CampaignBeacon, normalize_utm_value, parse_link_key};
use crate::{limits, s};

#[derive(Deserialize)]
struct LinkUtms {
    utm_source: String,
    utm_medium: String,
    utm_campaign: String,
    utm_content: String,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ResolvedCampaignHit {
    pub link_key: String,
    pub utm_source: String,
    pub utm_medium: String,
    pub utm_campaign: String,
    pub utm_content: String,
}

pub fn merge_hydrated_utms(
    link_key: Option<&str>,
    beacon: &CampaignBeacon,
    hydrated: Option<(&str, &str, &str, &str)>,
) -> Option<ResolvedCampaignHit> {
    let (key, src, med, cmp, cnt) = match (link_key, hydrated) {
        (Some(k), Some((hs, hm, hc, hcnt))) => (
            k.to_string(),
            if beacon.utms.utm_source.is_empty() { normalize_utm_value(hs) } else { beacon.utms.utm_source.clone() },
            if beacon.utms.utm_medium.is_empty() { normalize_utm_value(hm) } else { beacon.utms.utm_medium.clone() },
            if beacon.utms.utm_campaign.is_empty() { normalize_utm_value(hc) } else { beacon.utms.utm_campaign.clone() },
            if beacon.utms.utm_content.is_empty() { normalize_utm_value(hcnt) } else { beacon.utms.utm_content.clone() },
        ),
        _ => (
            String::new(),
            beacon.utms.utm_source.clone(),
            beacon.utms.utm_medium.clone(),
            beacon.utms.utm_campaign.clone(),
            beacon.utms.utm_content.clone(),
        ),
    };
    if key.is_empty() && src.is_empty() && med.is_empty() && cmp.is_empty() && cnt.is_empty() {
        None
    } else {
        Some(ResolvedCampaignHit { link_key: key, utm_source: src, utm_medium: med, utm_campaign: cmp, utm_content: cnt })
    }
}

pub(super) async fn store_campaign_beacon(db: &D1Database, day: &str, path: &str, beacon: &CampaignBeacon) {
    let (parsed_key, hydrated) = if let Some((ch, slug)) = parse_link_key(&beacon.link_key) {
        let key = format!("{ch}/{slug}");
        let row = match db
            .prepare("SELECT utm_source, utm_medium, utm_campaign, utm_content FROM campaign_links WHERE channel = ?1 AND slug = ?2 LIMIT 1")
            .bind(&[s(&ch), s(&slug)])
        {
            Ok(q) => match q.first::<LinkUtms>(None).await {
                Ok(v) => v,
                Err(_) => return,
            },
            Err(_) => return,
        };
        (Some(key), row)
    } else {
        (None, None)
    };
    let h_refs = hydrated.as_ref().map(|r| (r.utm_source.as_str(), r.utm_medium.as_str(), r.utm_campaign.as_str(), r.utm_content.as_str()));
    let Some(hit) = merge_hydrated_utms(parsed_key.as_deref(), beacon, h_refs) else {
        return;
    };
    let res = match db
        .prepare(
            "INSERT INTO campaign_hits \
             (day, path, link_key, utm_source, utm_medium, utm_campaign, utm_content, edge_clicks, preview_bots, beacon_visits) \
             VALUES (?1,?2,?3,?4,?5,?6,?7,0,0,1) \
             ON CONFLICT (day, path, link_key, utm_source, utm_medium, utm_campaign, utm_content) \
             DO UPDATE SET beacon_visits = beacon_visits + 1",
        )
        .bind(&[s(day), s(path), s(&hit.link_key), s(&hit.utm_source), s(&hit.utm_medium), s(&hit.utm_campaign), s(&hit.utm_content)])
    {
        Ok(q) => q.run().await,
        Err(e) => Err(e),
    };
    if let Err(e) = res {
        limits::note_write_failure(&e.to_string());
        console_error!("kokumi: campaign_hits not stored ({e})");
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::types::UtmTuple;

    #[test]
    fn hydrates_k_utms_and_drops_unknown_link_key() {
        let b = CampaignBeacon { link_key: "x/launch".into(), utms: UtmTuple::default() };
        let res = merge_hydrated_utms(Some("x/launch"), &b, Some(("x", "social", "dec-launch", "thread-1"))).unwrap();
        assert_eq!(res.link_key, "x/launch");
        assert_eq!((res.utm_source.as_str(), res.utm_medium.as_str(), res.utm_campaign.as_str(), res.utm_content.as_str()), ("x", "social", "dec-launch", "thread-1"));

        // Unknown _k without organic UTMs is ignored cleanly.
        assert_eq!(merge_hydrated_utms(Some("x/bogus"), &b, None), None);
    }
}
