#[path = "campaigns_parse.rs"]
mod parse;

use serde::Deserialize;
use worker::wasm_bindgen::JsValue;
use worker::*;

use crate::s;
use crate::types::{LinkStatus, parse_allowed_origins};
use parse::{CampaignLinkOut, CampaignWriteCmd, parse_campaign_write};

#[derive(Deserialize)]
struct ExistingRow {
    target_path: String,
    utm_source: String,
    utm_medium: String,
    utm_campaign: String,
    utm_content: String,
    utm_term: String,
    created_at: i64,
}

pub(super) async fn upsert(
    db: &D1Database,
    env: &Env,
    body: &serde_json::Value,
    now_ms: i64,
) -> Result<std::result::Result<serde_json::Value, &'static str>> {
    let raw_origins = env.var("ALLOWED_ORIGINS").ok().map(|v| v.to_string()).unwrap_or_default();
    let owned = parse_allowed_origins(&raw_origins);
    let refs: Vec<&str> = owned.iter().map(String::as_str).collect();
    let cmd = match parse_campaign_write(body, &refs) {
        Ok(c) => c,
        Err(msg) => return Ok(Err(msg)),
    };
    match cmd {
        CampaignWriteCmd::Archive { channel, slug } => {
            let existing = db
                .prepare(
                    "SELECT target_path, utm_source, utm_medium, utm_campaign, utm_content, utm_term, created_at \
                     FROM campaign_links WHERE channel = ?1 AND slug = ?2 LIMIT 1",
                )
                .bind(&[s(&channel), s(&slug)])?
                .first::<ExistingRow>(None)
                .await?;
            let Some(row) = existing else {
                return Ok(Err("campaign link not found"));
            };
            db.prepare("UPDATE campaign_links SET status = 'archived' WHERE channel = ?1 AND slug = ?2")
                .bind(&[s(&channel), s(&slug)])?
                .run()
                .await?;
            let link = CampaignLinkOut {
                channel, slug, target_path: row.target_path, utm_source: row.utm_source,
                utm_medium: row.utm_medium, utm_campaign: row.utm_campaign, utm_content: row.utm_content,
                utm_term: row.utm_term, status: LinkStatus::Archived, created_at: row.created_at,
            };
            Ok(Ok(serde_json::json!({ "link": link, "created_at": row.created_at })))
        }
        CampaignWriteCmd::Upsert { channel, slug, target_path, utms, status } => {
            db.prepare(
                "INSERT INTO campaign_links \
                 (channel, slug, target_path, utm_source, utm_medium, utm_campaign, utm_content, utm_term, status, created_at) \
                 VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10) \
                 ON CONFLICT(channel, slug) DO UPDATE SET \
                 target_path = excluded.target_path, utm_source = excluded.utm_source, \
                 utm_medium = excluded.utm_medium, utm_campaign = excluded.utm_campaign, \
                 utm_content = excluded.utm_content, utm_term = excluded.utm_term, status = excluded.status",
            )
            .bind(&[
                s(&channel), s(&slug), s(&target_path), s(&utms.utm_source), s(&utms.utm_medium),
                s(&utms.utm_campaign), s(&utms.utm_content), s(&utms.utm_term), s(status.as_str()),
                JsValue::from_f64(now_ms as f64),
            ])?
            .run()
            .await?;
            let link = CampaignLinkOut {
                channel, slug, target_path, utm_source: utms.utm_source, utm_medium: utms.utm_medium,
                utm_campaign: utms.utm_campaign, utm_content: utms.utm_content, utm_term: utms.utm_term,
                status, created_at: now_ms,
            };
            Ok(Ok(serde_json::json!({ "link": link, "created_at": now_ms })))
        }
    }
}
