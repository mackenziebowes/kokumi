//! The page script's reports (/api/hit, /api/engaged, /api/events): a view keyed by IP, how long and how far it was read,
//! and every component it showed and what was done with each.
mod store;

use crate::types::*;
use crate::{classify, db_of, own_host, s};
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
                post: PostRecord::from_beacon(&body),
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
    store::store_page_event(&db, &event, &visitor).await?;
    Ok(Response::empty()?.with_status(204))
}

