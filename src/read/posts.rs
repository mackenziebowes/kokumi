//! /api/v1/posts: post records declared by the page beacon.
use crate::s;
use worker::*;

pub(super) async fn report(db: &D1Database, q: &impl Fn(&str) -> Option<String>) -> Result<Response> {
    let path = q("path").unwrap_or_default();
    let label = q("label").unwrap_or_default();
    let posts = db
        .prepare(
            "SELECT path, title, published_at, label FROM posts \
             WHERE (?1 = '' OR path = ?1) AND (?2 = '' OR label = ?2) \
             ORDER BY COALESCE(published_at, '') DESC, path ASC LIMIT 500",
        )
        .bind(&[s(&path), s(&label)])?
        .all()
        .await?
        .results::<serde_json::Value>()?;
    let truncated = posts.len() == 500;
    Response::from_json(&serde_json::json!({ "posts": posts, "truncated": truncated }))
}
