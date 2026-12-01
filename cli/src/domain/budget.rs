use serde::Serialize;

/// Optional token budget parsed from `--budget 2k` or `--budget 1500`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct TokenBudget {
    pub max_tokens: usize,
}

/// Output verbosity / raw-string disclosure level.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DisclosureMode {
    Aggregated,
    Raw,
}

/// Parse a budget string (`1500` or `2k`) into `TokenBudget`.
pub fn parse_budget(raw: &str) -> Option<TokenBudget> {
    let s = raw.trim().to_ascii_lowercase();
    let tokens = if let Some(num) = s.strip_suffix('k') {
        num.parse::<usize>().ok()?.checked_mul(1000)?
    } else {
        s.parse::<usize>().ok()?
    };
    (tokens >= 64).then_some(TokenBudget { max_tokens: tokens })
}

/// Estimate tokens (`chars / 4`, min 1) for a serializable value.
pub fn estimate_tokens<T: Serialize>(value: &T) -> usize {
    let bytes = serde_json::to_string(value).map(|s| s.len()).unwrap_or(0);
    bytes.div_ceil(4).max(1)
}

/// Deterministically keep prefix items within `budget`, returning `(kept, omitted_count)`.
pub fn trim_to_budget<T: Serialize>(
    overhead_tokens: usize,
    items: Vec<T>,
    budget: TokenBudget,
) -> (Vec<T>, usize) {
    let mut used = overhead_tokens;
    let mut kept = Vec::new();
    let total = items.len();
    for item in items {
        let cost = estimate_tokens(&item);
        if used + cost > budget.max_tokens {
            break;
        }
        used += cost;
        kept.push(item);
    }
    let omitted = total.saturating_sub(kept.len());
    (kept, omitted)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_budget_and_trims_deterministically() {
        assert_eq!(parse_budget("2k"), Some(TokenBudget { max_tokens: 2000 }));
        assert_eq!(parse_budget("500"), Some(TokenBudget { max_tokens: 500 }));
        assert_eq!(parse_budget("10"), None);

        let items = vec!["alpha_item_long_text", "beta_item_long_text", "gamma_item_long_text"];
        let (kept, omitted) = trim_to_budget(40, items, TokenBudget { max_tokens: 54 });
        assert_eq!(kept.len() + omitted, 3);
        assert!(omitted >= 1);
    }
}
