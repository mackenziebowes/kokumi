//! Shared pure edge-hit builder used by direct fetch, inverted sidecar, and Tail Worker.
use std::net::IpAddr;

use crate::classify;
use crate::host_guard::normalize_host;
use crate::ranges::Book;
use crate::types::{Caller, Hit, PageKind};

pub fn query_ref_tag(query: Option<&str>) -> String {
    let raw = query.unwrap_or("").trim_start_matches('?');
    for key in ["ref", "utm_source"] {
        for pair in raw.split('&') {
            if let Some((k, v)) = pair.split_once('=')
                && k == key
            {
                let tag = classify::ref_tag(v);
                if !tag.is_empty() {
                    return tag;
                }
            }
        }
    }
    String::new()
}

pub fn build_hit(
    day: &str,
    path: &str,
    query: Option<&str>,
    ua: Option<&str>,
    ip_str: Option<&str>,
    referer: Option<&str>,
    host: Option<&str>,
    book: &Book,
) -> Option<Hit> {
    if !path.starts_with('/') {
        return None;
    }
    let clean_path: String = path.split(['?', '#']).next().unwrap_or("").chars().take(200).collect();
    let kind = classify::kind_of(&clean_path)?;
    let ip: Option<IpAddr> = ip_str.and_then(|v| v.parse().ok());
    let caller = classify::caller(book, ua, ip);
    let (operator, product) = match &caller {
        Caller::Agent { operator, product, .. } => (operator.name().to_string(), product.name().to_string()),
        _ => (String::new(), String::new()),
    };
    let own = normalize_host(host.unwrap_or(""));
    let own_hosts: Vec<&str> = if own.is_empty() { vec![] } else { vec![own.as_str()] };
    let referrer_host = referer.map(|r| classify::referrer_host(r, &own_hosts)).unwrap_or_default();
    let referrer_path = match kind {
        PageKind::Page => referer.map(|r| classify::referrer_path(r, &own_hosts)).unwrap_or_default(),
        _ => String::new(),
    };
    Some(Hit {
        day: day.to_string(),
        path: clean_path,
        kind,
        ref_tag: query_ref_tag(query),
        referrer_host,
        referrer_path,
        audience: classify::audience(&caller),
        operator,
        product,
    })
}
