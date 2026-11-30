//! The read API: bearer-token reads of what Kokumi holds, one route per report (counts, hits, internal,
//! views, links, components, tools). pagebook pulls these daily.

mod components;
mod counts;
mod hits;
mod internal;
mod links;
mod tools;
mod views;

use crate::db_of;
use worker::*;

fn same(a: &str, b: &str) -> bool {
    a.len() == b.len() && a.bytes().zip(b.bytes()).fold(0u8, |acc, (x, y)| acc | (x ^ y)) == 0
}

/// `?day=`: empty when absent, the day when it is YYYY-MM-DD, a 400 answer otherwise.
pub(super) fn one_day_of(given: Option<String>) -> std::result::Result<String, Response> {
    let d = given.unwrap_or_default();
    if d.is_empty() || (d.len() == 10 && d.chars().enumerate().all(|(i, c)| if i == 4 || i == 7 { c == '-' } else { c.is_ascii_digit() })) {
        Ok(d)
    } else {
        Err(Response::error("day must be YYYY-MM-DD", 400).expect("a 400 response builds"))
    }
}

pub(crate) async fn read_api(req: &Request, url: &Url, env: &Env) -> Result<Response> {
    let secret = match env.secret("READ_TOKEN") {
        Ok(t) => t.to_string(),
        Err(_) => return Response::error("the read token is not set", 503),
    };
    let given = req.headers().get("authorization")?.unwrap_or_default();
    let given = given.strip_prefix("Bearer ").unwrap_or("");
    if secret.is_empty() || !same(given, &secret) {
        return Response::error("send the read token as: Authorization: Bearer <token>", 401);
    }
    let q = |k: &str| url.query_pairs().find(|(a, _)| a == k).map(|(_, v)| v.to_string());
    let db = db_of(&env)?;
    match url.path() {
        "/api/v1/counts" => counts::report(&db, &q).await,
        "/api/v1/hits" => hits::report(&db, &q).await,
        "/api/v1/internal" => internal::report(&db, &q).await,
        "/api/v1/views" => views::report(&db, &q).await,
        "/api/v1/links" => links::report(&db, &q).await,
        "/api/v1/components" => components::report(&db, &q).await,
        "/api/v1/tools" => tools::report(&db, &q).await,
        _ => Response::error("not found: /api/v1/counts, /api/v1/hits, /api/v1/internal, /api/v1/views, /api/v1/links, /api/v1/components or /api/v1/tools (?days=7, ?day=YYYY-MM-DD, &path=, &tool=)", 404),
    }
}
