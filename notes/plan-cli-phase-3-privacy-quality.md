# Plan — CLI Phase 3: Privacy & Data Quality

Target scope from [kokumi-cli-design.html](file:///home/mpb/dev/projects/kokumi/notes/kokumi-cli-design.html) §10, §11, §14, §15 and [kokumi-monetization.html](file:///home/mpb/dev/projects/kokumi/notes/kokumi-monetization.html) §4:
- Daily-rotating, never-stored salt at the edge
- Raw IP removed from D1 by default (per-site opt-in, off by default)
- Confidence bands (`ConfidenceBand`) propagated across API + CLI
- Canary page / classifier drift check in `kokumi health`
- `kokumi privacy --table` reading live site config and feeding `site/src/content/privacy-rows.ts`

---

## 1. The Ladder Results

### Problem Statement
Eliminate raw IP persistence from Kokumi by default, rotate the visitor-key salt daily without persisting daily salts to D1, formalize confidence bands across the Worker API and CLI, detect classifier drift via a canary check, and auto-generate the privacy table directly from deployed site config.

### Viewpoint/Role
Privacy Engineer & Data-Quality Lead building verifiable, zero-PII-by-default analytics.

### Drunk & On Drugs
Delete the `ip` column from `views`, hash the IP with `md5(ip)` (no salt, so every day matches forever and can be rainbow-tabled in 2 seconds), hand-edit `privacy-rows.ts` whenever you remember, and label every edge hit as `"100% real human"` so the charts look bigger.

### A standard professional
Mix `today()` into the SHA-256 hash (`SHA256(VISITOR_SALT + day + ip + ua)`), stop writing `ip` to D1 unless an env var `KEEP_RAW_IP=true` is set, add a `GET /api/v1/privacy` route returning the Worker's active flags, implement `kokumi privacy --table` outputting `{name, keeps, omits}` JSON/TS, and map `Audience` strings to confidence bands in the CLI.

*Why the rung below couldn't perceive this:* It thought "don't store the IP" was enough, ignoring rainbow-table reversal when a static secret sits beside the hash, and treating the privacy page as static documentation rather than a live contract.

### A top tier professional
Build privacy and data quality as **compile-time + runtime verifiable invariants**:
1. **Ephemeral daily salt + zero raw IP by default (`Visitor` redesign via `mbsi-first-principles`):**
   - Redesign `Visitor` in `src/types/visitor.rs` from `Keyed { ip, key, place }` vs `Anonymous { country }` to an explicit privacy-first union:
     - `Visitor::Standard { key: Option<String>, raw_ip: Option<String>, place: PlaceTier }` where `raw_ip` is **always `None`** unless an explicit per-site opt-in `RAW_IP_OPT_IN=1` is enabled (and even then, never for EU/EEA/UK/CH).
   - **Never-stored daily salt:** Generate a random 32-byte salt per UTC/site day held *only in memory* inside a tiny Cloudflare `DailySalt` Durable Object (or Worker isolate fallback seeded from `VISITOR_SALT + day` only if DO isn't bound), discarded automatically when the day rolls over—nothing written to D1, KV, or logs. Once the day ends, the salt is gone forever, making cross-day linking and retrospective brute-force mathematically impossible.
   - **Country-only default vs Place detail:** Expose `PlaceGranularity` (`CountryOnly | FullPlace`) controlled by explicit config so the "We can't see who you are" claim matches exact stored columns (see Open Decisions #1).
2. **Generated privacy contract (`GET /api/v1/privacy` + `kokumi privacy --table`):**
   - The Worker derives its `PrivacyPosture` directly from live bindings/flags (`raw_ip_opt_in`, `place_granularity`, `ephemeral_salt_mode`, `eu_protection`), so `kokumi privacy --table` emits `{ name, keeps, omits }[]` matching `site/src/content/privacy-rows.ts` (`--format json|ts|md`). The marketing privacy page can be generated/checked in CI against the real Worker config—impossible to drift silently.
3. **End-to-end confidence bands + canary classifier probe:**
   - Standardize `/api/v1/counts` and `/api/v1/hits` to emit canonical `ConfidenceBand` strings (`verified-agent`, `claimed-agent`, `likely-person`, `unknown`, `cited-confirmed`, `cited-likely`), folding or preserving `unconfirmed-browser`/`unrecognised` cleanly via the open union.
   - Add a deterministic **classifier canary** (`GET /api/v1/health` or `kokumi health --canary`): runs fixed known-good `(user_agent, ip, path)` vectors through the Worker's live `classify::caller` + `ranges::Book` and asserts exact expected `ConfidenceBand` + `AgentProduct` outputs. If `ranges/` breaks or a classification rule regresses, `kokumi health` exits `3` (`HealthAlert`).

*Why the rung below couldn't perceive this:* It relied on static `VISITOR_SALT` (recoverable if the Worker secret is ever rotated/leaked), trusted that `privacy-rows.ts` matched production, and only checked beacon freshness instead of verifying the classifier itself was healthy.

### Move 37
Turn the privacy posture into a **cryptographically self-attesting proof**: `GET /api/v1/privacy` returns a structural manifest of the active D1 table columns (`PRAGMA table_info(views)`) + live env flags, and `kokumi privacy --table --verify` asserts at CI/deploy time that *zero* rows in `views` contain non-null `ip` when `raw_ip_opt_in == false`. The public `/features/privacy` page can show not just *what the code says*, but a signed timestamp of the last verified zero-PII audit check.

*Why the rung below couldn't perceive this:* It still treated privacy statements as prose describing intended config rather than an empirical invariant verified against actual D1 schema and rows.

---

## 2. Core Data Structures & State Machines (Design First)

### 2.1 Worker Domain (`src/types/visitor.rs` & `src/privacy.rs`)

```rust
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum SaltMode {
    EphemeralDailyDo, // random 32-byte RAM salt per day in Durable Object, never persisted
    DailyDerived,     // fallback SHA-256(VISITOR_SALT || day) when DO not bound
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum PlaceGranularity {
    CountryOnly, // keeps country only; region, city, asn, network omitted
    FullPlace,   // keeps country, region, city, asn, network outside EU/EEA/UK/CH
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct PrivacyConfig {
    pub raw_ip_opt_in: bool,        // default: false
    pub salt_mode: SaltMode,
    pub place_granularity: PlaceGranularity,
    pub eu_anonymous: bool,         // always true
}
```

Redesigned `Visitor` (`src/types/visitor.rs` — replacing `Visitor::Keyed { ip, key, place }`):
```rust
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Visitor {
    /// Standard privacy-preserving visitor: daily key only, optional raw IP only if explicitly opted in.
    Measured {
        key: Option<String>,
        raw_ip: Option<String>, // always None unless PrivacyConfig.raw_ip_opt_in == true
        country: String,
        region: Option<String>,
        city: Option<String>,
        asn: Option<u32>,
        network: Option<String>,
    },
    /// EU/EEA/UK/CH visitors: never keyed, no IP, no sub-country place.
    Anonymous { country: String },
}
```

### 2.2 Confidence Band Mapping (`src/types.rs` + `cli/src/domain/contract.rs`)

| Source Event | Worker `Audience` | Canonical `ConfidenceBand` |
|---|---|---|
| Edge IP in `ranges/` + matching UA | `verified-agent` | `verified-agent` |
| Edge UA claims agent, IP outside `ranges/` | `claimed-agent` | `claimed-agent` |
| Page beacon fired (`/api/hit`) | `visits` / `views` | `likely-person` |
| Edge `unconfirmed-browser` / `unrecognised` | `unconfirmed-browser` / `unrecognised` | `unknown` (or preserved; see Open Decision #2) |
| Visit with AI answer-engine referrer | `referrer_host` / `ref` | `cited-confirmed` (Phase 4) |

### 2.3 CLI & API DTOs (`cli/src/domain/privacy.rs`)

```rust
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PrivacyRow {
    pub name: String,
    pub keeps: String,
    pub omits: String,
}
```
Exact match to `site/src/content/privacy-rows.ts` (`export type PrivacyRow = { name: string; keeps: string; omits: string };`).

---

## 3. Affected Files & 5,000-Char Split Boundaries

### Worker (`src/`)
- `src/types/visitor.rs` — redesign `Visitor` enum + `PrivacyConfig` (`< 4,000` chars)
- `src/privacy.rs` — `read_privacy_config(env)`, `privacy_rows(&PrivacyConfig)`, `DailySalt` DO or daily salt derivation (`< 4,500` chars)
- `src/page.rs` & `src/page/store.rs` — pass `PrivacyConfig` + daily salt into `visitor_of`; stop writing `ip` to `views` when `raw_ip` is `None`; ensure `tool/forward.rs` uses the same daily salt
- `src/read/privacy.rs` & `src/read.rs` — add `GET /api/v1/privacy` returning `PrivacyConfig` + generated `PrivacyRow[]`
- `src/read/canary.rs` & `src/read.rs` — add `GET /api/v1/health` (or `/api/v1/canary`) running fixed `(ua, ip, path)` classifier assertions against `ranges::Book`
- `schema.sql` — keep `ip TEXT` nullable on `views` for backwards-compatibility / explicit opt-in sites, update doc comments

### CLI (`cli/src/`)
- `cli/src/domain/privacy.rs` (< 3,500 chars) — `PrivacyRow`, `PrivacyFormat` (`Json | Ts | Markdown`), `render_privacy_table`
- `cli/src/domain/parse.rs` / `cli/src/domain/flags.rs` — add `privacy --table [--format json|ts|md]`
- `cli/src/domain/health.rs` — incorporate canary check results from `/api/v1/health` into `HealthState` (`CanaryDrift` variant -> `ExitCode::HealthAlert`)
- `cli/src/domain/registry.rs` — mark `privacy` as `"live"` in `describe_payload()`
- `cli/src/ports/mod.rs` & `cli/src/adapters/http_curl.rs` — add `fetch_privacy` + canary call

### Site Propagation (`site/`)
- `site/src/content/privacy-rows.ts` — add header comment marking generated source + sync test verifying `kokumi privacy --table --format ts` matches `privacy-rows.ts`
- `site/src/content/features.ts` — update `feature("privacy", ...)` from `"deciding"` to `"live"` once shipped

---

## 4. Verification Plan
1. `cargo test` (root Worker crate): unit tests verifying `Visitor::Measured` leaves `raw_ip == None` by default, `PrivacyConfig` defaults to `raw_ip_opt_in = false`, and `privacy_rows` accurately reflects opt-in flips.
2. `cargo test --manifest-path cli/Cargo.toml --offline`: unit + integration tests for `kokumi privacy --table --format json|ts|md` and `CanaryDrift` in `kokumi health`.
3. `bun test --cwd site` & `bun tools/file-size.ts`: 0 files over 5,000 characters; `privacy.test.ts` stays green.

---

## 5. Open Decisions Before Building Phase 3
1. **Reader view detail outside EU (`kokumi-cli-design.html` §15 #4):** Cut `region`, `city`, and `network` to **country-only** by default (cleanest backing for *"We can't see who you are"*), or keep them with the daily hash?
2. **Band granularity (`§15 #2`):** Keep `unconfirmed-browser` and `unrecognised` as separate bands in `/api/v1/counts`, or fold both into `unknown` in the CLI?
3. **"Forget a reader" (`§15 #3`):** With daily-rotating salts and no raw IP stored, yesterday's visitor key cannot be linked—drop `forget-reader` except for opt-in raw-IP sites?
4. **Daily salt implementation:** Use a Cloudflare `DailySalt` Durable Object (true RAM-only never-persisted salt, requires adding a DO binding in `wrangler.*.jsonc`), or `SHA-256(VISITOR_SALT + day)` (zero extra Cloudflare bindings)?
