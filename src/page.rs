//! The page script's reports (/api/hit, /api/engaged, /api/events): a view keyed by IP, how long and how far it was read,
//! and every component it showed and what was done with each.
use crate::types::*;
use crate::{classify, db_of, own_host, s, today};
use worker::wasm_bindgen::JsValue;
use worker::*;

/// EU, EEA and UK visitors are counted without their IP or a device key (design #1508 rev 6, assumption 4).
pub(crate) fn visitor_of(req: &Request, salt: &str) -> Visitor {
    // read request.cf field by field: the crate's accessors unwrap and can abort the Worker
    let cf = worker::js_sys::Reflect::get(req.inner(), &s("cf")).unwrap_or(JsValue::UNDEFINED);
    let field = |k: &str| worker::js_sys::Reflect::get(&cf, &s(k)).ok().filter(|v| !v.is_undefined() && !v.is_null());
    let text_of = |k: &str| field(k).and_then(|v| v.as_string()).unwrap_or_default();
    let country = text_of("country");
    let protected = text_of("isEUCountry") == "1" || matches!(country.as_str(), "GB" | "IS" | "LI" | "NO" | "CH");
    let ip = req.headers().get("cf-connecting-ip").ok().flatten().unwrap_or_default();
    if protected || ip.is_empty() || salt.is_empty() {
        return Visitor::Anonymous { country };
    }
    use sha2::{Digest, Sha256};
    let ua = req.headers().get("user-agent").ok().flatten().unwrap_or_default();
    let digest = Sha256::digest(format!("{salt}\n{ip}\n{ua}").as_bytes());
    let key: String = digest.iter().take(12).map(|b| format!("{b:02x}")).collect();
    let place = Place {
        country,
        region: text_of("region"),
        city: text_of("city"),
        asn: field("asn").and_then(|v| v.as_f64()).unwrap_or(0.0) as u32,
        network: text_of("asOrganization"),
    };
    Visitor::Keyed { ip, key, place }
}

fn text(v: &serde_json::Value, k: &str, max: usize) -> String {
    v[k].as_str().unwrap_or("").chars().take(max).collect()
}

/// The page script's three reports. Viewed keeps Pane's visits count (same contract as visits.ts) and adds a view row.
pub async fn page_event(mut req: Request, env: &Env, route: &str) -> Result<Response> {
    if req.method() != Method::Post {
        let h = Headers::new();
        h.set("allow", "POST")?;
        return Ok(Response::empty()?.with_status(405).with_headers(h));
    }
    let salt = env.secret("VISITOR_SALT").map(|s| s.to_string()).unwrap_or_default();
    let visitor = visitor_of(&req, &salt);
    let body: serde_json::Value = req.json().await.unwrap_or(serde_json::Value::Null);
    let own = req.url().map(|u| own_host(&u)).unwrap_or_default();
    let view = text(&body, "view", 40);
    let event = match route {
        "/api/hit" => {
            let path = match body["path"].as_str() {
                Some(p) if p.starts_with('/') => p.split(['?', '#']).next().unwrap_or("").chars().take(200).collect::<String>(),
                _ => return Ok(Response::empty()?.with_status(204)),
            };
            PageEvent::Viewed {
                view,
                path,
                ref_tag: classify::ref_tag(body["ref"].as_str().unwrap_or("")),
                referrer_host: classify::referrer_host(body["referrer"].as_str().unwrap_or(""), &[own.as_str()]),
                screen: text(&body, "screen", 10),
                language: text(&body, "language", 5),
                device: Device::parse(&body["device"]),
            }
        }
        "/api/engaged" => PageEvent::Engaged {
            view,
            visible_ms: body["visible_ms"].as_u64().unwrap_or(0).min(86_400_000) as u32,
            deepest_scroll: body["deepest_scroll"].as_u64().unwrap_or(0).min(100) as u8,
        },
        _ => {
            let path = text(&body, "path", 200);
            let events: Vec<ComponentEvent> = body["events"].as_array().cloned().unwrap_or_default().iter().take(300).filter_map(|e| {
                let ms = e["ms"].as_u64().unwrap_or(0).min(86_400_000) as u32;
                Some(ComponentEvent {
                    component: text(e, "c", 160),
                    area: text(e, "a", 20),
                    section: text(e, "s", 100),
                    interaction: Interaction::parse(e["k"].as_str()?, ms)?,
                    n: e["n"].as_u64().unwrap_or(1).min(1000) as u32,
                })
            }).filter(|e| !e.component.is_empty() && (e.n > 0 || e.interaction.parts().1 > 0)).collect();
            if events.is_empty() || view.is_empty() { return Ok(Response::empty()?.with_status(204)); }
            PageEvent::Components { view, path, events }
        }
    };
    let db = db_of(env)?;
    store_page_event(&db, &event, &visitor).await?;
    Ok(Response::empty()?.with_status(204))
}

async fn store_page_event(db: &D1Database, e: &PageEvent, v: &Visitor) -> Result<()> {
    let at = JsValue::from_f64(Date::now().as_millis() as f64);
    match e {
        PageEvent::Viewed { view, path, ref_tag, referrer_host, screen, language, device } => {
            db.prepare("INSERT INTO visits (day, path, ref, referrer_host, n) VALUES (?1,?2,?3,?4,1) ON CONFLICT (day, path, ref, referrer_host) DO UPDATE SET n = n + 1")
                .bind(&[s(&today()), s(path), s(ref_tag), s(referrer_host)])?.run().await?;
            if view.is_empty() { return Ok(()); } // the old script sends no view id
            let null = JsValue::NULL;
            let (ip, key, country, region, city, asn, network) = match v {
                Visitor::Keyed { ip, key, place } => (s(ip), s(key), s(&place.country), s(&place.region), s(&place.city), JsValue::from_f64(place.asn as f64), s(&place.network)),
                Visitor::Anonymous { country } => (null.clone(), null.clone(), s(country), null.clone(), null.clone(), null.clone(), null),
            };
            let row = [s(view), s(&today()), at, s(path), s(ref_tag), s(referrer_host), s(screen), s(language), ip, key, country, region, city, asn, network];
            let mut with_device = row.to_vec();
            with_device.push(device.map(|d| s(d.name())).unwrap_or(JsValue::NULL));
            let stored = db.prepare("INSERT OR IGNORE INTO views (view, day, at, path, ref, referrer_host, screen, language, ip, visitor, country, region, city, asn, network, device) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16)")
                .bind(&with_device)?.run().await;
            if let Err(e) = stored {
                // A database not yet given migrations/2026-11-28-views-device.sql has no device column: keep the view without its class.
                console_error!("kokumi: view stored without its device class ({e}); run migrations/2026-11-28-views-device.sql on this database");
                db.prepare("INSERT OR IGNORE INTO views (view, day, at, path, ref, referrer_host, screen, language, ip, visitor, country, region, city, asn, network) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15)")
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

