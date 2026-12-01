# Plan — CLI Phase 2: Safety & Token Scoping

Target scope from [kokumi-cli-design.html](file:///home/mpb/dev/projects/kokumi/notes/kokumi-cli-design.html) §5, §8, §9, §14:
- `--raw` (opt-in raw external strings; default aggregates/bounded output)
- `--budget <tokens>` (token-budgeted response trimming with exact `omitted` drill-down)
- Canary injection CI (automated regression suite against poisoned referrers/paths/UTMs)
- API rate limits + per-token audit logging on the Worker
- Scoped tokens (`read`, `write`, `admin`) with expiry & rotation replacing single `READ_TOKEN`

---

## 1. The Ladder Results

### Problem Statement
Harden both the Kokumi Rust CLI (`cli/`) and the Cloudflare Worker (`/api/v1/*`) so an autonomous assistant holding a read token can query analytics safely without leaking credentials, overflowing its context window, or executing prompt injections embedded in visitor-written traffic strings, while every API call is scoped, rate-limited, and audited.

### Viewpoint/Role
Staff Security & Agent-Tooling Architect designing the trust boundary between untrusted public traffic data, a Cloudflare Worker API, and an autonomous CLI user.

### Drunk & On Drugs
Add a `--raw` flag that dumps raw D1 rows straight to stdout, keep `READ_TOKEN` as one eternal shared secret in `wrangler.jsonc`, chop JSON strings mid-object with `.truncate(2000)` when `--budget` is passed so the JSON fails to parse, and write an `"audit_log"` line with `console.log(token)` so the token shows up in Cloudflare logs.

### A standard professional
Add `tokens` and `audit_log` tables to D1 storing SHA-256 hashes of bearer tokens with a `scope` column (`read`, `write`, `admin`) and `expires_at`. Add a Cloudflare rate limiter binding on `/api/v1/*` keyed by token ID. In the CLI, add `--budget` (approximating tokens at `chars / 4` and popping items off `data` until within budget) and `--raw` (enabling `raw_items` or full untrusted fields only when passed). Add a GitHub Actions workflow running `cargo test --test canary_fixtures`.

*Why the rung below couldn't perceive this:* It thought security meant "require a password" rather than separating privileges, hashing stored tokens, bounding responses cleanly, and testing against adversarial inputs.

### A top tier professional
Design the trust boundary from first principles around three invariants:
1. **Token lifecycle as an explicit state machine & hashed-at-rest D1 store (`api_tokens`):**
   - Never store raw tokens in D1; store `token_id` (short public prefix `kkm_<8hex>` for logs/audit) + `token_hash` (SHA-256 of secret) + `scope` (`Read | Write | Admin`) + `expires_at` + `revoked_at` + `last_seen_ip_hash` (or country/ASN hash for "used from somewhere new" alerts without storing raw IP).
   - Constant-time hash comparison (`same()` already in `src/read.rs`).
   - Explicit `AuthDecision` enum (`Allowed { token_id, scope } | MissingHeader | Malformed | UnknownToken | Expired { expired_at } | Revoked | InsufficientScope { required, actual } | RateLimited`) so audit logging captures *why* a call succeeded or failed without ever touching the secret.
   - Clean transition from legacy `READ_TOKEN`: support `READ_TOKEN` *only* as an explicit fallback when `api_tokens` has zero active rows (or emit a `legacy_token` warning header) so existing single-token deploys don't break mid-migration while new deploys are strictly scoped.
2. **Budgeting as deterministic, schema-valid item ranking (`--budget`):**
   - Never truncate serialized JSON bytes. Serialize candidate `data` items one by one against a strict byte/token estimator (`chars / 4` + envelope overhead), keeping highest-priority items (largest delta / alert severity) until the budget is reached, and moving the remainder into `omitted` with exact re-query hints (`--raw`, `--since`, `--all`).
   - `--raw` never removes the `{"untrusted": ..., "truncated": ...}` wrapper or NFKC/control/bidi stripping; it *only* unlocks unaggregated/raw-string fields (e.g. UTM tags, full path list, individual hits) inside `Untrusted` envelopes.
3. **Canary injection CI that tests *both* the CLI sanitizer and an agent prompt-harness:**
   - Keep offline Rust canary tests (`canary_fixtures.rs`) for every injection class (bidi, zero-width, Unicode tags, fullwidth homoglyphs, JSON-breakout quotes, markdown link injection), AND add a deterministic CI gate (plus optional live-model smoke check when an API key is present) asserting zero untrusted raw strings ever escape `{"untrusted": ...}`.

*Why the rung below couldn't perceive this:* It bolted `--budget` onto serialization and treated `READ_TOKEN` replacement as a binary switch without thinking about safe token prefixes (`token_id`), hashed-at-rest auditability, "new location" anomaly detection without raw IPs, or graceful migration.

### Move 37
Make **capability-attenuated, single-purpose queries** the default: every `read` token has an attached `QueryPolicy` (allowed commands/routes, max window days, whether `--raw` is permitted at all). Even if an agent's context is compromised during a `--raw` run, its read token can be policy-pinned to `moved` + `health` only (disallowing `--raw` or `views` entirely) until a human grants a temporary `--raw`-capable token. On the Worker side, emit a signed/hashed `x-kokumi-audit-anomaly` signal whenever `token_id` is suddenly used from a new Cloudflare colo/country or user-agent family so `kokumi health` surfaces token-theft anomalies directly in the morning briefing.

*Why the rung below couldn't perceive this:* It assumed all `read` tokens have identical power over every read route and every flag (`--raw`).

---

## 2. Core Data Structures & State Machines (Design First)

### 2.1 Worker Domain (`src/auth/` — Rust 2024, `< 5,000` chars per file)

```rust
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub enum TokenScope {
    Read,   // GET /api/v1/*
    Write,  // POST /api/v1/goals, settings (Phase 5+)
    Admin,  // token mint/rotate/revoke, raw-IP opt-in
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum AuthState {
    Allowed { token_id: String, scope: TokenScope, legacy: bool, new_origin: bool },
    MissingBearer,
    InvalidOrUnknown,
    Expired { token_id: String, expired_at: i64 },
    Revoked { token_id: String },
    ForbiddenScope { token_id: String, required: TokenScope, actual: TokenScope },
    RateLimited { token_id: String },
}
```

### 2.2 D1 Schema Additions (`schema.sql` + `migrations/2026-12-xx-scoped-tokens.sql`)

```sql
CREATE TABLE IF NOT EXISTS api_tokens (
  token_id TEXT PRIMARY KEY,          -- public prefix, e.g. kkm_a1b2c3d4
  token_hash TEXT NOT NULL UNIQUE,    -- hex(sha256(raw_token))
  scope TEXT NOT NULL CHECK (scope IN ('read', 'write', 'admin')),
  label TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  expires_at INTEGER,                 -- NULL only for explicit non-expiring break-glass
  revoked_at INTEGER,
  last_country TEXT,
  last_colo TEXT
);

CREATE TABLE IF NOT EXISTS api_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  token_id TEXT NOT NULL,             -- 'anonymous' | 'legacy_read_token' | token_id
  route TEXT NOT NULL,
  scope_required TEXT NOT NULL,
  outcome TEXT NOT NULL,              -- allowed | denied | expired | revoked | forbidden | rate_limited
  status INTEGER NOT NULL,
  country TEXT NOT NULL DEFAULT '',
  colo TEXT NOT NULL DEFAULT '',
  new_origin INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS api_audit_log_at ON api_audit_log (token_id, at DESC);
```

### 2.3 CLI Domain (`cli/src/domain/`)

```rust
/// Output verbosity / raw-string disclosure level (CLI Phase 2).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DisclosureMode {
    Aggregated, // default: counts, deltas, sanitized summaries
    Raw,        // --raw: includes individual hits/UTM tags, STILL sanitized inside Untrusted
}

/// Optional token budget parsed from `--budget 2k` or `--budget 1500`.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct TokenBudget {
    pub max_tokens: usize,
}
```

- `BudgetTrim<T>`: pure helper taking `(envelope_overhead_tokens, items: Vec<T>, budget: TokenBudget)` -> `(kept: Vec<T>, omitted_by_budget: usize)` using deterministic `serde_json::to_string(&item).len() / 4` per item, never breaking JSON validity.
- New `ErrorEnvelope` codes: `"token_expired"` (exit `4`), `"insufficient_scope"` (exit `4`), `"rate_limited"` (exit `5` or `1` — keep consistent with `ExitCode`), `"budget_too_small"` (exit `2`).

---

## 3. Affected Files & 5,000-Char Split Boundaries

### Worker (`src/`)
- `schema.sql` & `migrations/2026-12-xx-scoped-tokens.sql` — add `api_tokens` and `api_audit_log`
- `src/auth.rs` + `src/auth/store.rs` + `src/auth/policy.rs` (split to keep each `< 5,000` chars):
  - `policy.rs`: `TokenScope`, `AuthState`, SHA-256 token hashing (`sha2` already in root `Cargo.toml`!), constant-time compare
  - `store.rs`: D1 lookup in `api_tokens`, legacy `READ_TOKEN` fallback only when `api_tokens` has 0 active rows, `api_audit_log` insert (via `ctx.wait_until`), `last_country`/`last_colo` change detection
  - `auth.rs`: `authenticate(&req, &env, &ctx, route, TokenScope::Read)` + `API_LIMIT` rate limiter check (`env.rate_limiter("API_LIMIT")`)
- `src/read.rs` — replace inline `READ_TOKEN` check with `auth::authenticate(...)`; pass `ctx` into `read_api` from `src/lib.rs`
- `src/lib.rs` — pass `&ctx` to `read_api`
- `wrangler.preview.jsonc` / template config — document optional `API_LIMIT` rate-limiting binding (`unsafe` / Cloudflare native ratelimit binding like `TOOL_LIMIT`)

### CLI (`cli/src/`)
- `cli/src/domain/budget.rs` (< 3,000 chars) — `TokenBudget`, `parse_budget("2k" | "1500")`, `trim_to_budget`
- `cli/src/domain/parse.rs` — add global/command flags `--budget <tokens>` and `--raw` (split `parse_flags.rs` if `parse.rs` approaches 5,000 chars; it is already 4,883 chars!)
- `cli/src/domain/moved.rs` — support `DisclosureMode::Raw` (include `ref_tag` and per-referrer breakdown inside `Untrusted` envelopes) and `trim_to_budget` integration
- `cli/src/domain/command.rs` & `cli/src/domain/errors.rs` — map `429` (`ApiError::RateLimited`) and `403`/`token_expired` cleanly; update `WindowMeta` / `OmittedSummary` when `--budget` trims items
- `cli/src/adapters/http_curl.rs` — distinguish HTTP `401` (`Unauthorized`), `403` (`ForbiddenScope`), `429` (`RateLimited`), and parse structured Worker error JSON (`error`, `expired_at`) if returned
- `cli/src/domain/registry.rs` — document `--budget` and `--raw` in `describe_payload()`
- `cli/tests/canary_fixtures.rs` & `.github/workflows/cli.yml` — run `cargo test --offline`, canary suite, and `bun tools/file-size.ts` on every PR

### Propagation Checklist
- Legacy `READ_TOKEN` references in `src/read.rs`, `README.md`, `site/src/content/features.ts` ("Read API"), and `kokumi describe` must be updated together when Phase 2 lands so docs don't contradict scoped tokens.
- Keep `cli/src/domain/parse.rs` < 5,000 chars by splitting shared flag parsing into `cli/src/domain/flags.rs` before adding `--budget` and `--raw`.

---

## 4. Verification Plan
1. `cargo test` (root Worker crate unit tests for `auth::policy`, token hashing, scope hierarchy, `AuthState` transitions)
2. `cargo test --manifest-path cli/Cargo.toml --offline` (unit tests for `parse_budget`, `trim_to_budget`, `--raw` sanitization, `401`/`403`/`429` handling, plus `canary_fixtures` and `http_curl_adapter`)
3. `bun tools/file-size.ts` — 0 files over 5,000 characters
4. Preview Worker smoke test (`wrangler deploy --config wrangler.preview.jsonc`) with `api_tokens` row + `curl`/CLI hitting `/api/v1/counts` and verifying `api_audit_log` rows and `429` under rapid burst.

---

## 5. Open Decisions Before Building Phase 2
1. **Token lifetime default:** `kokumi-cli-design.html` §15 asks how short is "short-lived" for a scheduled cron job (e.g., 90 days default for `read`, 24 hours for `write`/`admin`, with explicit `--expires` override)?
2. **Legacy `READ_TOKEN` cutoff:** Should `READ_TOKEN` stay supported as a fallback when `api_tokens` is empty (zero-downtime migration), or be removed immediately?
3. **Token mint/admin path in Phase 2 vs Phase 5:** Should Phase 2 include a minimal `kokumi token create|list|revoke` (or Worker bootstrap CLI helper) so scoped tokens can be minted without hand-inserting SHA-256 hashes into D1?
