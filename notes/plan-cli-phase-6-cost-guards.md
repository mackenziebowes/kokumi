# Plan — CLI Phase 6: Cost Guards & Loud Failures

Target scope from [kokumi-cli-design.html](file:///home/mpb/dev/projects/kokumi/notes/kokumi-cli-design.html) §12, §14:
- Cloudflare free-plan limit guards surfaced in `kokumi health`
- Exit code `5` (`ExitCode::Limit`) with plain `meaning` and concrete `fix` when approaching/hitting free-plan limits
- Loud failure guarantees: counting drops (`ctx.wait_until` / D1 errors / write-limit failures) are recorded/counted rather than disappearing silently
- Never auto-upgrades anyone onto a paid plan

---

## 1. The Ladder Results

### Problem Statement
Ensure a viral traffic spike or D1 quota exhaustion on a self-hosted Cloudflare free plan never creates a silent analytics outage or a surprise bill—surfacing quota pressure and dropped writes loudly through `kokumi health` (exit code `5`).

### Viewpoint/Role
Reliability & FinOps Engineer designing zero-surprise billing and loud failure telemetry for serverless Cloudflare Workers + D1.

### Drunk & On Drugs
Hard-code `"max_requests": 100000` from memory into a README comment, ignore `ctx.wait_until` errors in `src/lib.rs`, and automatically run `wrangler` to flip the user's Cloudflare account onto Workers Paid when traffic spikes.

### A standard professional
Check Cloudflare's documented Workers & D1 free-tier limits at build time and place them in a small config/constants file (`src/limits.rs` or `cli/limits.json`). Estimate today's D1 row writes and DB size via `SELECT SUM(n)` + `PRAGMA page_count * page_size` in a `GET /api/v1/limits` (or `/api/v1/health`) endpoint. In `kokumi health`, emit a warning at 80% and exit `5` (`ExitCode::Limit`) at 90%+.

*Why the rung below couldn't perceive this:* It thought "cost guard" meant estimating usage from `hits` rows alone, forgetting that actual D1 write failures happen *inside* `ctx.wait_until` and that `hits` stops growing the moment writes start failing—so an estimator built only on `hits` goes blind right when D1 hits its cap.

### A top tier professional
Combine **proactive quota telemetry** with **out-of-band loud failure counters**:
1. **Build-time-synced limit manifest (`limits/cloudflare-free.json`):**
   - Never hard-code Cloudflare free-plan quotas from memory. Store them in `limits/cloudflare-free.json` with a `source_url` and `verified_at` timestamp fetched from Cloudflare's official Workers & D1 pricing/limits docs at build/release time (checked by a CI/sync script).
   - Both the Worker (`include_str!`) and CLI read the same manifest—single source of truth.
2. **D1 write-error & drop detector (`drop_ledger` / isolate ring + D1 `health_drops`):**
   - Today `src/lib.rs` does `if let Err(e) = record(&db, &hit).await { console_error!(...) }`. When D1 rejects writes (e.g., daily write quota exceeded or DB full), `hits` stops updating *and* D1 itself might reject inserts into a `health_drops` table!
   - Solution: keep a lightweight per-isolate `AtomicU64` drop counter (`DROPPED_WRITES`) + last error kind (`QuotaExceeded | DbFull | Transient`) returned directly on `/api/v1/health`, **plus** attempt an isolated `write_drop_marker` when `record()` fails from non-storage errors. Any `dropped_writes > 0` immediately triggers `HealthState::WriteDropDetected` (or `LimitHit` -> exit `5` when the error matches D1 quota/size errors).
3. **Explicit `LimitStatus` state machine in `kokumi health`:**
   - States: `Ok (< 75%) | ApproachingLimit (75%–94%) -> ExitCode::Limit (5) | LimitExhausted (>= 95% or quota error observed) -> ExitCode::Limit (5) | Unknown`.
   - `meaning` tells the owner plainly which resource is hot (e.g., *"Today's D1 writes are at 84% of the free-plan daily cap. Kokumi will never upgrade your plan automatically."*), and `fix` gives the exact non-destructive next step (e.g., `kokumi health --limits` or reviewing Cloudflare's Workers/D1 plan page).
4. **Prioritized exit-code precedence in `evaluate_health`:**
   - When both a stale beacon and a limit exhaustion happen simultaneously (the common case when D1 hits quota!), **report `ExitCode::Limit (5)` first** so the agent sees the *root cause* (quota exhaustion) instead of chasing a bogus "check your `<script>` tag" alert!

*Why the rung below couldn't perceive this:* It didn't realize that quota exhaustion *causes* `NoBeacons`/`StaleBeacon` as a downstream symptom, and that relying on D1 to log D1 write failures fails when D1 itself is full or over quota.

### Move 37
Add **graceful load-shedding tiers** (opt-in only, off by default): when D1 writes reach e.g. 85% of the free daily cap, the Worker can automatically shed *high-cardinality detail writes* (`component_events` and per-view `views` rows) while preserving *low-cardinality daily aggregates* (`hits` and `visits`, which share `ON CONFLICT DO UPDATE` keys and cost orders of magnitude fewer writes on popular pages)—stretching a 100k-write free quota to survive a 1M-hit viral spike, while still exiting `5` in `kokumi health` with a loud notice that detail shedding occurred.

*Why the rung below couldn't perceive this:* It treated every D1 write (`hits` aggregate vs `component_events` per-interaction row) as equally expendable or equally precious during a traffic spike.

---

## 2. Core Data Structures & State Machines (Design First)

### 2.1 Shared Limits Manifest (`limits/cloudflare-free.json`)

```json
{
  "verified_at": "YYYY-MM-DD",
  "sources": [
    "https://developers.cloudflare.com/workers/platform/limits/",
    "https://developers.cloudflare.com/d1/platform/limits/"
  ],
  "workers_requests_per_day": 0,
  "d1_rows_read_per_day": 0,
  "d1_rows_written_per_day": 0,
  "d1_storage_bytes": 0
}
```
*(Exact values populated from Cloudflare's official docs at build/implementation time, never guessed from memory.)*

### 2.2 Limit & Health State Types (`cli/src/domain/health.rs` + `src/read/health.rs`)

```rust
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum LimitLevel {
    Ok,
    NearLimit,      // >= 75% of any free-plan threshold -> ExitCode::Limit (5)
    LimitReached,   // >= 95% or explicit D1 quota error observed -> ExitCode::Limit (5)
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct QuotaGauge {
    pub resource: String,     // "d1_writes_today" | "d1_storage_bytes" | "worker_requests_est"
    pub used: u64,
    pub limit: u64,
    pub pct: u8,
    pub level: LimitLevel,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct LimitSnapshot {
    pub level: LimitLevel,
    pub dropped_writes: u64,
    pub last_drop_reason: Option<String>,
    pub gauges: Vec<QuotaGauge>,
}
```

Updated `HealthState` priority order:
1. `LimitExhausted` / `NearLimit` -> `ExitCode::Limit` (`5`)
2. `WriteDropDetected` -> `ExitCode::HealthAlert` (`3`)
3. `NoBeacons` / `StaleBeacon` / `CanaryDrift` -> `ExitCode::HealthAlert` (`3`)
4. `TruncatedData` / `QuietSite` / `Healthy` -> `ExitCode::Ok` (`0`)

---

## 3. Affected Files & 5,000-Char Split Boundaries

### Limits Manifest & Sync Tooling
- `limits/cloudflare-free.json` — verified free-plan limits + `verified_at` + doc URLs
- `tools/sync-cf-limits.ts` (< 3,000 chars) — fetches/checks Cloudflare docs limits at build/release time (optional CI check so stale limits fail loudly)

### Worker (`src/`)
- `src/limits.rs` (< 3,500 chars) — parses `include_str!("../limits/cloudflare-free.json")`, tracks per-isolate `AtomicU64` dropped-write count + classified `DropReason` (`Quota`, `Storage`, `Other`), queries D1 daily row write proxies + `PRAGMA page_count * page_size`
- `src/lib.rs` & `src/page/store.rs` — record D1 write failures into `limits::note_write_failure(&err)` instead of only `console_error!`
- `src/read/health.rs` (built in Phase 3/6) — include `limits: LimitSnapshot` in `GET /api/v1/health`

### CLI (`cli/src/`)
- `cli/src/domain/limits.rs` (< 3,500 chars) — `LimitLevel`, `QuotaGauge`, `LimitSnapshot`, `evaluate_limits`
- `cli/src/domain/health.rs` — integrate `LimitSnapshot` with `Limit` (`5`) precedence over `StaleBeacon` (`3`), keeping `< 5,000` chars
- `cli/src/domain/command.rs` & `cli/src/domain/errors.rs` — emit `ExitCode::Limit` (`5`) with plain `meaning` and non-upgrading `fix`

---

## 4. Verification Plan
1. `cargo test` (root Worker crate): unit tests for `limits::note_write_failure` classifying quota vs transient errors and computing `QuotaGauge` percentages
2. `cargo test --manifest-path cli/Cargo.toml --offline`:
   - Simulated traffic spike hitting 80% and 100% D1 write thresholds -> `kokumi health` exits `5` (`ExitCode::Limit`) with clear `meaning` and `fix`
   - Combined stale-beacon + limit-exhausted fixture -> confirms exit code `5` wins over `3` (root cause before symptom)
3. `bun tools/file-size.ts` — 0 files over 5,000 characters.

---

## 5. Open Decisions Before Building Phase 6
1. **Warning vs alert threshold:** Trigger `ExitCode::Limit` (`5`) at **80%** usage or **90%** usage (or warn at 75% in `warnings[]` with exit `0` and exit `5` at 90%+)?
2. **Spike shedding (Move 37):** Keep Phase 6 purely alert-only (`never modifies collection`), or add an opt-in `SHED_DETAILS_NEAR_LIMIT=1` flag that preserves `hits`/`visits` while dropping `views`/`component_events` above 85%?
3. **Sync cadence for Cloudflare limits:** Fetch Cloudflare docs via `tools/sync-cf-limits.ts` during release CI only, or fail local builds if `verified_at` is > 90 days old?
