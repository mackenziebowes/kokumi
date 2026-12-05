//! Same-visit funnel. A visit is the daily visitor key already stored on views.
use serde_json::{Value, json};

use super::matcher::{Hit, Step, matches};
use super::text::untrusted;

pub const CONV_FLOOR: u64 = 20;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Grain { Day, Hour }

pub fn fold(hits: &[Hit], steps: &[Step], grain: Grain, truncated: bool) -> Value {
    let mut groups: Vec<(String, Vec<usize>)> = Vec::new();
    for (i, hit) in hits.iter().enumerate() {
        if hit.visitor.is_empty() { continue; }
        if let Some((_, idxs)) = groups.iter_mut().find(|(v, _)| v == &hit.visitor) {
            idxs.push(i);
        } else {
            groups.push((hit.visitor.clone(), vec![i]));
        }
    }
    let mut totals = vec![0u64; steps.len()];
    let mut arrivals: Vec<Arrival> = Vec::new();
    let mut times: Vec<TimeRow> = Vec::new();
    for (_, idxs) in &groups {
        let mut order = idxs.clone();
        order.sort_by_key(|i| (hits[*i].at, *i));
        let Some(reached) = reach(hits, &order, steps) else { continue };
        let entry = order.iter().map(|i| &hits[*i]).find(|h| h.is_page()).unwrap_or(&hits[order[0]]);
        let bucket = if grain == Grain::Hour { entry.hour.as_str() } else { entry.day.as_str() };
        for i in 0..reached { totals[i] += 1; }
        bump_arrival(&mut arrivals, entry, reached, steps.len());
        bump_time(&mut times, bucket, reached, steps.len());
    }
    json!({
        "attribution": "same-visit",
        "grain": if grain == Grain::Hour { "hour" } else { "day" },
        "floor": CONV_FLOOR,
        "truncated": truncated,
        "note": "A visit is the daily visitor key Kokumi already stores. It ends at midnight America/Vancouver. Keys and IPs are not returned.",
        "steps": step_json(steps, &totals),
        "by_arrival": arrivals.into_iter().map(|a| a.json()).collect::<Vec<_>>(),
        "by_time": times.into_iter().map(|t| t.json()).collect::<Vec<_>>(),
    })
}

fn reach(hits: &[Hit], order: &[usize], steps: &[Step]) -> Option<usize> {
    if steps.is_empty() { return None; }
    let mut prev: Option<(i64, usize)> = None;
    let mut n = 0usize;
    for step in steps {
        let found = order.iter().copied().find(|i| {
            let hit = &hits[*i];
            let time_ok = match prev { None => true, Some((t, p)) => hit.at > t || (hit.at == t && *i != p) };
            time_ok && step.any.iter().any(|m| matches(m, hit))
        });
        let Some(i) = found else { break };
        prev = Some((hits[i].at, i));
        n += 1;
    }
    if n == 0 { None } else { Some(n) }
}

struct Arrival { campaign: String, host: String, entry: String, counts: Vec<u64> }
struct TimeRow { bucket: String, counts: Vec<u64> }

fn bump_arrival(rows: &mut Vec<Arrival>, entry: &Hit, reached: usize, n: usize) {
    let campaign = entry.ref_tag.clone();
    let host = entry.host.clone();
    let path = entry.path.clone();
    if let Some(row) = rows.iter_mut().find(|r| r.campaign == campaign && r.host == host && r.entry == path) {
        for i in 0..reached { row.counts[i] += 1; }
    } else {
        let mut counts = vec![0u64; n];
        for i in 0..reached { counts[i] = 1; }
        rows.push(Arrival { campaign, host, entry: path, counts });
    }
}

fn bump_time(rows: &mut Vec<TimeRow>, bucket: &str, reached: usize, n: usize) {
    if let Some(row) = rows.iter_mut().find(|r| r.bucket == bucket) {
        for i in 0..reached { row.counts[i] += 1; }
    } else {
        let mut counts = vec![0u64; n];
        for i in 0..reached { counts[i] = 1; }
        rows.push(TimeRow { bucket: bucket.to_string(), counts });
    }
}

fn step_json(steps: &[Step], counts: &[u64]) -> Vec<Value> {
    steps.iter().enumerate().map(|(i, s)| {
        let mut row = json!({"ord": i, "label": s.label, "visitors": counts[i]});
        if i > 0 { row["from_previous"] = super::band::wilson(counts[i], counts[i - 1], CONV_FLOOR); }
        row
    }).collect()
}

impl Arrival {
    fn json(self) -> Value {
        json!({
            "campaign": untrusted(&self.campaign),
            "referrer_host": untrusted(&self.host),
            "entry_path": untrusted(&self.entry),
            "visitors": self.counts,
        })
    }
}

impl TimeRow {
    fn json(self) -> Value { json!({"bucket": self.bucket, "visitors": self.counts}) }
}
