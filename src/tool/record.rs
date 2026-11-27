//! One tool_events row per call, written after the answer is on its way.
use super::*;

/// Writes the row after the response is on its way. A failed write is logged and the call is lost from the count.
pub(super) fn record(env: &Env, ctx: &Context, e: ToolEvent) {
    let Ok(db) = db_of(env) else { return };
    ctx.wait_until(async move {
        let (visitor, country) = match &e.visitor {
            Visitor::Keyed { key, place, .. } => (s(key), place.country.clone()),
            Visitor::Anonymous { country } => (worker::wasm_bindgen::JsValue::NULL, country.clone()),
        };
        let r = e.reported;
        let run = db
            .prepare("INSERT INTO tool_events (day, at, tool, input, outcome, verdict, turnstile, audience, operator, product, visitor, country) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12)")
            .bind(&[s(&e.day), (e.at as f64).into(), s(&e.tool), s(&short(&r.input, 253)), s(&short(&r.outcome, 40)), s(&short(&r.verdict, 40)), s(&short(&r.turnstile, 20)), s(e.audience.name()), s(&e.operator), s(&e.product), visitor, s(&short(&country, 8))]);
        match run {
            Ok(q) => {
                if let Err(err) = q.run().await {
                    console_error!("kokumi: dropped a tool row ({}): {err}", e.tool);
                }
            }
            Err(err) => console_error!("kokumi: bad tool row ({}): {err}", e.tool),
        }
    });
}

/// A call as recorded.
pub struct ToolEvent {
    pub day: String,
    pub at: u64,
    pub tool: String,
    pub(super) reported: Reported,
    pub audience: Audience,
    pub operator: String,
    pub product: String,
    pub visitor: Visitor,
}
