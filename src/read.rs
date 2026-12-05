//! The read API: bearer-token reads of what Kokumi holds, one route per report.
//! Authenticated via scoped tokens (`src/auth.rs`).

mod campaigns;
pub(crate) mod campaigns_calc;
mod citations;
pub(crate) mod citations_calc;
pub(crate) mod citations_canon;
mod citations_rows;
mod components;
mod counts;
mod geo;
mod defs;
mod goals;
mod health;
mod ladders;
mod loop_rows;
mod hits;
mod internal;
mod links;
mod posts;
mod privacy;
mod reading;
mod since;
mod tools;
mod views;

use crate::auth::{Need, authenticate};
use crate::db_of;
use worker::*;

/// `?day=`: empty when absent, the day when it is YYYY-MM-DD, a 400 answer otherwise.
pub(super) fn one_day_of(given: Option<String>) -> std::result::Result<String, Response> {
    let d = given.unwrap_or_default();
    if d.is_empty() || (d.len() == 10 && d.chars().enumerate().all(|(i, c)| if i == 4 || i == 7 { c == '-' } else { c.is_ascii_digit() })) {
        Ok(d)
    } else {
        Err(Response::error("day must be YYYY-MM-DD", 400).expect("a 400 response builds"))
    }
}

pub(crate) async fn read_api(req: &Request, url: &Url, env: &Env, ctx: &Context) -> Result<Response> {
    let route = url.path();
    let need = match route {
        "/api/v1/goals" | "/api/v1/markers" | "/api/v1/campaign-links" => Need::ListConfig,
        _ => Need::Read,
    };
    let _auth = match authenticate(req, env, ctx, route, need).await? {
        Ok(state) => state,
        Err(resp) => return Ok(resp),
    };
    let q = |k: &str| url.query_pairs().find(|(a, _)| a == k).map(|(_, v)| v.to_string());
    let db = db_of(env)?;
    match route {
        "/api/v1/counts" => counts::report(&db, &q).await,
        "/api/v1/campaigns" => campaigns::report(&db, &q).await,
        "/api/v1/citations" => citations::report(&db, &q).await,
        "/api/v1/hits" => hits::report(&db, &q).await,
        "/api/v1/internal" => internal::report(&db, &q).await,
        "/api/v1/views" => views::report(&db, &q).await,
        "/api/v1/links" => links::report(&db, &q).await,
        "/api/v1/components" => components::report(&db, &q).await,
        "/api/v1/tools" => tools::report(&db, &q).await,
        "/api/v1/geo" => geo::report(&db, &q).await,
        "/api/v1/goals" => goals::report(&db).await,
        "/api/v1/ladders" => ladders::report(&db, &q).await,
        "/api/v1/reading" => reading::report(&db, &q).await,
        "/api/v1/markers" => defs::markers(&db).await,
        "/api/v1/campaign-links" => defs::campaign_links(&db).await,
        "/api/v1/since" => since::report(&db, &q).await,
        "/api/v1/posts" => posts::report(&db, &q).await,
        "/api/v1/privacy" => privacy::report(env).await,
        "/api/v1/health" => health::report(&db).await,
        _ => Response::error("not found: /api/v1/counts, /api/v1/citations, /api/v1/hits, /api/v1/internal, /api/v1/views, /api/v1/links, /api/v1/components, /api/v1/tools, /api/v1/geo, /api/v1/goals, /api/v1/ladders, /api/v1/reading, /api/v1/markers, /api/v1/campaign-links, /api/v1/since, /api/v1/posts, /api/v1/privacy, or /api/v1/health", 404),
    }
}
