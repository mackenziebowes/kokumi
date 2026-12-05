//! Honest rates: a sample floor, then a Wilson band. No ratio on a tiny base.
use serde_json::{Value, json};

pub fn wilson(hits: u64, base: u64, floor: u64) -> Value {
    if base < floor {
        return json!({"status": "below_floor", "min": floor, "reached": hits, "base": base});
    }
    let (per_100, low, high) = wilson_per_100(hits, base);
    json!({"status": "measured", "per_100": per_100, "low": low, "high": high, "reached": hits, "base": base})
}

pub fn count_band(before: u64, after: u64, floor: u64) -> Value {
    if before < floor || after < floor {
        return json!({"status": "below_floor", "min": floor, "before": before, "after": after});
    }
    let delta = after as i64 - before as i64;
    let se = ((before + after) as f64).sqrt();
    let margin = (1.96 * se).round() as i64;
    json!({
        "status": "measured", "before": before, "after": after,
        "delta": delta, "low": delta - margin, "high": delta + margin,
    })
}

pub fn ratio_shift(before_k: u64, before_n: u64, after_k: u64, after_n: u64, floor: u64) -> Value {
    if before_n < floor || after_n < floor {
        return json!({"status": "below_floor", "min": floor, "before_n": before_n, "after_n": after_n});
    }
    let (b, blo, bhi) = wilson_per_100(before_k, before_n);
    let (a, alo, ahi) = wilson_per_100(after_k, after_n);
    let delta = a - b;
    let margin = (b - blo).max(bhi - b) + (a - alo).max(ahi - a);
    json!({
        "status": "measured",
        "before_per_100": b, "after_per_100": a, "delta_per_100": delta,
        "low": delta - margin, "high": delta + margin,
    })
}

fn wilson_per_100(hits: u64, base: u64) -> (i64, i64, i64) {
    let n = base as f64;
    let p = hits as f64 / n;
    let z = 1.96_f64;
    let z2 = z * z;
    let denom = 1.0 + z2 / n;
    let center = (p + z2 / (2.0 * n)) / denom;
    let margin = z * ((p * (1.0 - p) / n) + z2 / (4.0 * n * n)).sqrt() / denom;
    let to = |x: f64| (x * 100.0).round().clamp(0.0, 100.0) as i64;
    (to(center), to(center - margin), to(center + margin))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn floor_blocks_a_one_hit_rate_and_wilson_stays_inside_0_100() {
        assert_eq!(wilson(1, 1, 20)["status"], "below_floor");
        let band = wilson(50, 100, 20);
        assert_eq!(band["status"], "measured");
        assert_eq!(band["per_100"], 50);
        assert!(band["low"].as_i64().unwrap() < 50);
        assert!(band["high"].as_i64().unwrap() > 50);
        assert!(band["high"].as_i64().unwrap() <= 100);
        assert_eq!(count_band(3, 9, 20)["status"], "below_floor");
        assert_eq!(count_band(20, 30, 20)["delta"], 10);
    }
}
