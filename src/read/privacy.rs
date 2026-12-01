//! /api/v1/privacy: live privacy config and generated table rows.
use crate::privacy::{config_from_env, privacy_rows};
use worker::*;

pub(super) async fn report(env: &Env) -> Result<Response> {
    let config = config_from_env(env);
    let rows = privacy_rows(&config);
    Response::from_json(&serde_json::json!({ "config": config, "rows": rows }))
}
