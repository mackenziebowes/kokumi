# Mission: Zero-Friction Onboarding (`2026-12-02`)

> Grounded in [zero-friction-onboarding-2026-12-02-sharpened.md](zero-friction-onboarding-2026-12-02-sharpened.md), [zero-friction-onboarding-2026-12-02-value.md](zero-friction-onboarding-2026-12-02-value.md), [zero-friction-onboarding-2026-12-02-ladder.md](zero-friction-onboarding-2026-12-02-ladder.md), and [kokumi-jbtd-grid.md](../kokumi-jbtd-grid.md) (**Priya**, **Devon**, **Nadia**). *(All 11 tasks from Tiers 2-4 kept in one mission.)*

## Guardrails & Verification Gate
- **Invariants:** `bun` only (never `npm`/`yarn`/`pnpm`); hexagonal domain/ports/adapters; discriminated unions; explicit state machines; every new/edited product source & test file `< 5,000` chars (`bun tools/file-size.ts`).
- **Privacy & Security:** Zero cookies (`RAW_IP_OPT_IN=false`); strict CSP (`script-src 'self'`); fail-open analytics (D1 errors never fail visitor responses); strip `x-kokumi-goal` before returning responses; never trust `{"untrusted": "..."}` or leak `KOKUMI_READ_TOKEN`.
- **Gate:** `cargo test`, `cargo test --manifest-path cli/Cargo.toml`, `cargo check --target wasm32-unknown-unknown`, `bun test --cwd dashboard`, `bun tools/file-size.ts`.

---

## Phase A — Zero-Fork Dynamic Site Edge AI Tracking

### Task 1: Optional `UPSTREAM` Service Binding & Topology Docs
- **Environment:** `src/lib.rs`, `src/serve.rs`, `wrangler.example.jsonc`, `README.md`, `skills/kokumi/references/install-and-onboard.md`.
- **Process:** Forward unmatched requests (all HTTP methods) to optional `UPSTREAM` Service Binding before falling back to `ASSETS`, preserving `PROJECTS` `/projects`; document Option A (partial route patterns) vs. Option C (`UPSTREAM`).
- **Done-when:** `UPSTREAM` forwards non-Kokumi `GET`/`POST` without forking; Option A/C documented; checks pass (`< 5,000` chars).

### Task 2: Discriminated `ServeTarget` & Fail-Open Edge Recording
- **Environment:** `src/serve.rs` (new), `src/lib.rs`, `src/store.rs`, `src/limits.rs`, `src/classify.rs`.
- **Process:** Model `ServeTarget` (`Projects | Upstream | Assets | CollectorOnly`); skip `classify`/`hit_of` on non-`GET`; resolve `db_of(&env)` fallibly (`if let Ok(db)`) and log via `limits::note_write_failure` so D1 failures never return `500`.
- **Done-when:** `cargo test` covers `ServeTarget` branches and non-`GET` skipping; zero `?` propagation on post-`serve` D1 writes; `< 5,000` chars.

### Task 3: Inverted Sidecar Edge-Hit Intake (`POST /api/internal/edge-hit`)
- **Environment:** `src/sidecar.rs` (new), `src/edge_hit.rs` (new), `src/lib.rs`, `install-and-onboard.md`.
- **Process:** Add `POST /api/internal/edge-hit` accepting `{ path, query, ip, user_agent, referer, host, status, goal }`, gated by `SIDECAR_SECRET` (`x-kokumi-sidecar-secret`) or `TokenScope::Write`, reusing `build_hit`/`store::record` fail-open; add Worker/Astro sidecar snippet to docs.
- **Done-when:** `cargo test` verifies payload parsing, `IP-Verified-AI` parity, and non-`200` filtering; docs include snippet; `< 5,000` chars.

### Task 4: Cloudflare Tail Worker Consumer (`tail`)
- **Environment:** `src/tail.rs` (new), `src/tail_test.rs` (new), `src/lib.rs`, `install-and-onboard.md`.
- **Process:** Extract pure `extract_tail` converting tail items into `(Option<Hit>, Option<(String, Vec<String>)>)` while skipping Kokumi routes (`/visit.js`, `/api/*`, `/go/*`); export `tail` via `#[wasm_bindgen(js_name = "tail")]` writing fail-open; document `tail_consumers`.
- **Done-when:** `cargo test` verifies tail-to-`Hit`, Kokumi route exclusion, and `x-kokumi-goal` extraction; `wasm32` check passes; `< 5,000` chars.

---

## Phase B — Conversion Goals & CSP-Safe Events

### Task 5: Reject Query Strings & Fragments in `page_reached` Goals
- **Environment:** `src/write/goals.rs`, `cli/src/domain/goals.rs`, `cli/tests/onboarding_dry_run.rs`.
- **Process:** Reject `page_reached` targets not starting with `/` (or starting `//`) or containing `?` / `#`, with actionable errors recommending `/contact/thanks`, `component_submitted`, or `x-kokumi-goal`; add Worker & CLI parity tests.
- **Done-when:** Worker `POST /api/v1/goals` (`400`) and CLI `goal add` (`Exit 2`) reject `/contact?sent=1`; `cargo test` passes; `< 5,000` chars.

### Task 6: Expose `window.kokumi.event(...)` Linked to Active `view`
- **Environment:** `assets/visit.js`, `dashboard/server/visit-onboarding.test.ts` (new).
- **Process:** Expose `window.kokumi = { view, event(component, opts) }` posting `/api/events` linked to `view` (normalizing `submit` -> `submitted`) and draining any pre-init `window.kokumi.q` queue.
- **Done-when:** `bun test --cwd dashboard` proves `window.kokumi.event` and queue drain send exact `view` UUID to `/api/events`.

### Task 7: Strict-CSP-Safe Declarative HTML Events (`meta` & `data-kokumi-event`)
- **Environment:** `assets/visit.js`, `dashboard/server/visit-onboarding.test.ts`, `install-and-onboard.md`.
- **Process:** Auto-scan `<meta name="kokumi:event" content="name[:kind]">` and `[data-kokumi-event]` on load and send one `/api/events` batch with `view` (zero inline JS); document Astro `?sent=1` meta pattern.
- **Done-when:** `bun test --cwd dashboard` proves declarative meta/attributes fire `/api/events` cleanly with zero inline JS; `< 5,000` chars.

### Task 8: Server-Side `x-kokumi-goal` Header Capture & Strip
- **Environment:** `src/goal_header.rs` (new), `src/lib.rs`, `src/tail.rs`, `install-and-onboard.md`.
- **Process:** Parse comma-separated `x-kokumi-goal` response headers, record into `component_events` (`area="server"`, `section="header"`, `kind="submitted"`) fail-open via `ctx.wait_until`, and strip `x-kokumi-goal` before returning `UPSTREAM` responses; consume in `tail.rs`.
- **Done-when:** `cargo test` verifies header parsing and invalid-name filtering; `UPSTREAM` responses strip `x-kokumi-goal`; `< 5,000` chars.

---

## Phase C — Prod-Safe Ingestion & Live Dry-Run Verification

### Task 9: `kokumi snippet --prod-host` Guard & Onboarding Docs
- **Environment:** `cli/src/domain/{cmd_types,flags_onboard,command,handlers_verify,snippet,registry_onboard}.rs`, `cli/tests/onboarding_dry_run.rs`, `install-and-onboard.md`.
- **Process:** Add `--prod-host <host>` to `kokumi snippet`; normalize host, add `data-prod-host="<host>"`, wrap Astro output in `{Astro.url.hostname.replace(/^www\./, "") === "<host>" && ...}`, and update registry + docs.
- **Done-when:** `cargo test --manifest-path cli/Cargo.toml` passes `snippet --platform astro --prod-host`; all files `< 5,000` chars.

### Task 10: Collector-Boundary Prod Guard (`visit.js` Local Skip + `CANONICAL_HOST`)
- **Environment:** `src/host_guard.rs` (new), `assets/visit.js`, `src/lib.rs`, `src/page.rs`, `wrangler.example.jsonc`, `dashboard/server/visit-onboarding.test.ts`.
- **Process:** Skip beacons in `visit.js` on `localhost`/`127.0.0.1`/`[::1]`/`file:` (unless `data-allow-local`) or `data-prod-host` mismatch; implement `evaluate_host` (`Live` | `NonCanonicalDryRun`) with `CANONICAL_HOST` in `src/lib.rs`, `src/page.rs`, `src/sidecar.rs`, `src/tail.rs`.
- **Done-when:** `visit-onboarding.test.ts` proves local/prod-host skipping; `cargo test` proves `host_guard.rs` blocks staging/preview hosts; `< 5,000` chars.

### Task 11: Live Dry-Run Contract Telemetry on Non-Canonical Hosts
- **Environment:** `src/dry_run.rs` (new), `src/page.rs`, `src/lib.rs`, `src/sidecar.rs`, `install-and-onboard.md`.
- **Process:** On `HostMode::NonCanonicalDryRun`, skip all D1 writes, run the full parser/meta/campaign pipeline in memory, return `200` JSON (`dry_run`, `would_record`, `warnings` incl. stripped query warning) + `X-Kokumi-Dry-Run: true` on beacons (and `X-Kokumi-Dry-Run: skipped-non-canonical` on proxied HTML); document DevTools/CI usage.
- **Done-when:** `cargo test` verifies `dry_run.rs` report + warnings; `bun tools/file-size.ts` passes (`0` over `5,000` chars).
