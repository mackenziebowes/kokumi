/// Write options supporting idempotency keys and `--dry-run` planning across write commands.
#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct WriteOptions {
    pub dry_run: bool,
    pub idempotency_key: Option<String>,
}

/// Return explicit key or derive a deterministic key from operation, timestamp, and salt.
pub fn resolve_idempotency_key(explicit: Option<&str>, op: &str, now_epoch_secs: i64, salt: &str) -> String {
    if let Some(raw) = explicit.map(str::trim).filter(|s| !s.is_empty()) {
        return raw.chars().take(128).collect();
    }
    let mut h: u64 = 0xcbf29ce484222325;
    for b in op.bytes().chain(salt.bytes()).chain(now_epoch_secs.to_le_bytes()) {
        h ^= b as u64;
        h = h.wrapping_mul(0x100000001b3);
    }
    format!("kkm-{op}-{now_epoch_secs}-{h:016x}")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_explicit_or_deterministic_keys() {
        assert_eq!(resolve_idempotency_key(Some(" my-key "), "goal", 100, "x"), "my-key");
        let a = resolve_idempotency_key(None, "goal", 100, "signup");
        let b = resolve_idempotency_key(None, "goal", 100, "signup");
        let c = resolve_idempotency_key(None, "goal", 101, "signup");
        assert_eq!(a, b);
        assert_ne!(a, c);
        assert!(a.starts_with("kkm-goal-100-"));
    }
}
