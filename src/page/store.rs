//! Writes the page script's three reports. page.rs parsed them; this only stores them.
use crate::types::*;
use crate::{s, today};
use worker::wasm_bindgen::JsValue;
use worker::*;

pub(super) async fn store_page_event(db: &D1Database, e: &PageEvent, v: &Visitor) -> Result<()> {
    let at = JsValue::from_f64(Date::now().as_millis() as f64);
    match e {
        PageEvent::Viewed { view, path, ref_tag, referrer_host, screen, language, device, post, campaign } => {
            db.prepare("INSERT INTO visits (day, path, ref, referrer_host, n) VALUES (?1,?2,?3,?4,1) ON CONFLICT (day, path, ref, referrer_host) DO UPDATE SET n = n + 1")
                .bind(&[s(&today()), s(path), s(ref_tag), s(referrer_host)])?.run().await?;
            if let Some(cmp) = campaign {
                super::campaign_store::store_campaign_beacon(db, &today(), path, cmp).await;
            }
            if let Some(note) = post {
                // The post is its own row. A missing table must not drop the visit.
                let title = note.title.as_deref().map(s).unwrap_or(JsValue::NULL);
                let published = note.published_at.as_deref().map(s).unwrap_or(JsValue::NULL);
                let label = note.label.map(|l| s(l.name())).unwrap_or(JsValue::NULL);
                let saved = match db.prepare(UPSERT_POST).bind(&[s(path), title, published, label]) {
                    Ok(q) => q.run().await,
                    Err(err) => Err(err),
                };
                if let Err(err) = saved {
                    crate::limits::note_write_failure(&err.to_string());
                    console_error!("kokumi: post not stored ({err})");
                }
            }
            if !v.geo.country.is_empty() {
                if let Ok(q) = db
                    .prepare("INSERT INTO geo_hits (day, country, region, city, n) VALUES (?1,?2,?3,?4,1) ON CONFLICT (day, country, region, city) DO UPDATE SET n = n + 1")
                    .bind(&[s(&today()), s(&v.geo.country), s(&v.geo.region), s(&v.geo.city)])
                {
                    if let Err(err) = q.run().await {
                        crate::limits::note_write_failure(&err.to_string());
                        console_error!("kokumi: geo_hits not stored ({err})");
                    }
                }
            }
            if view.is_empty() { return Ok(()); } // the old script sends no view id
            let null = JsValue::NULL;
            let ip = v.raw_ip.as_deref().map(s).unwrap_or_else(|| null.clone());
            let key = v.key.as_deref().map(s).unwrap_or_else(|| null.clone());
            let country = s(&v.geo.country);
            let row = [s(view), s(&today()), at, s(path), s(ref_tag), s(referrer_host), s(screen), s(language), ip, key, country];
            let mut with_device = row.to_vec();
            with_device.push(device.map(|d| s(d.name())).unwrap_or(null));
            let stored = db.prepare("INSERT OR IGNORE INTO views (view, day, at, path, ref, referrer_host, screen, language, ip, visitor, country, device) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)")
                .bind(&with_device)?.run().await;
            if let Err(e) = stored {
                // A database not yet given migrations/2026-11-28-views-device.sql has no device column: keep the view without its class.
                console_error!("kokumi: view stored without its device class ({e}); run migrations/2026-11-28-views-device.sql on this database");
                db.prepare("INSERT OR IGNORE INTO views (view, day, at, path, ref, referrer_host, screen, language, ip, visitor, country) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11)")
                    .bind(&row)?.run().await?;
            }
        }
        PageEvent::Engaged { view, visible_ms, deepest_scroll } => {
            db.prepare("UPDATE views SET visible_ms = MAX(visible_ms, ?2), deepest_scroll = MAX(deepest_scroll, ?3) WHERE view = ?1")
                .bind(&[s(view), JsValue::from_f64(*visible_ms as f64), JsValue::from_f64(*deepest_scroll as f64)])?.run().await?;
        }
        PageEvent::Components { view, path, events } => {
            let day = today();
            let statements: Vec<D1PreparedStatement> = events.iter().filter_map(|e| {
                let (kind, ms) = e.interaction.parts();
                db.prepare("INSERT INTO component_events (view, day, path, component, area, section, kind, n, ms) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9) \
                            ON CONFLICT (view, component, area, section, kind) DO UPDATE SET n = n + excluded.n, ms = ms + excluded.ms")
                    .bind(&[s(view), s(&day), s(path), s(&e.component), s(&e.area), s(&e.section), s(kind), JsValue::from_f64(e.n as f64), JsValue::from_f64(ms as f64)])
                    .ok()
            }).collect();
            db.batch(statements).await?;
        }
    }
    Ok(())
}
