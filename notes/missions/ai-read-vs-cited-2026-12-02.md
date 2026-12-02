# Mission: AI Read-vs-Cited Per Page (`ai-traffic`: `partial` -> `live`) (`2026-12-02`)

> Grounded in [ai-read-vs-cited-jbtd.md](../features/ai-read-vs-cited-jbtd.md) and [ai-read-vs-cited-ladders.md](../features/ai-read-vs-cited-ladders.md). *(All 7 approved tasks kept.)*

## Mission Guardrails & Verification Gate
- **Invariants (`AGENTS.md` + Kokumi):** `bun` only (never `npm`, `yarn`, or `pnpm`); hexagonal domain/ports/adapters; discriminated unions; explicit state machines; CSS Grid over Flexbox; `0px` sharp corners; `Sora` headings + `Geist` body + tabular monospace telemetry; zero UI eyebrows; zero em dashes (`—`) in `site/src/` and proof exports.
- **File-Size Limit:** Every new or edited product source and test file strictly `< 5,000` characters (`bun tools/file-size.ts`; split modules cleanly rather than crossing 5k).
- **Schema & Epistemic Boundary:** **Zero D1 schema migrations** (`hits` and `visits` already store `day`, `path`, `kind`, `ref`, `referrer_host`, `audience`, `operator`, `product`, `n`). Never blend `verified-agent` with `claimed-agent`, never blend `Retrieval` with `Training` crawlers, never return `NaN`/`Infinity`, wrap every untrusted path in `sanitize_untrusted` (`{"untrusted": "..."}`) in CLI output, and never leak `KOKUMI_READ_TOKEN` to browsers.
- **Verification Gate:** `cargo test` (root) + `cargo test --manifest-path cli/Cargo.toml` + `bun test --cwd dashboard` + `bun run --cwd dashboard build` + `bun test --cwd site` + `bun run --cwd site build` + `bun run --cwd site lint:css` + `lint:font` + `lint:contrast` + `bun tools/file-size.ts` + headless Chromium `1440px`/`375px` check (`dashboard/` + `/features/ai-traffic`, zero Playwright).

---

## Decomposed Tasks (Items 1–7)

### Task 1: Pure Rust Citation Domain & Canonicalization
- **Environment:** Read `src/classify.rs`, `src/types.rs`, `cli/src/domain/{citations,agents}.rs`, `src/classify/referrer.rs`. Write `src/types/citation.rs` (new, export in `src/types.rs`) and `src/read/citations_calc.rs` (new pure join/math module + unit tests).
- **Process:**
  1. Define discriminated unions & row types: `BotIntent` (`Retrieval | Training | Unknown`), `CitationState` (`CitedConverting | ZeroClickAbsorption | TrainingOnly | ClaimedOnly | ConfirmedNoEdgeRead | Quiet`), `RatioStatus` (`BelowFloor { min_retrieval: u64 } | Computed { confirmed_per_100_retrieval: u32 }`), `EngineCount`, and `PageCitationRow`. Map all 11 `AgentProduct` variants explicitly: `Retrieval` = `OAI-SearchBot`, `ChatGPT-User`, `Perplexity-User`, `Claude-User`, `Claude-SearchBot`, `Google-user-triggered`; `Training` = `GPTBot`, `ClaudeBot`; `Unknown` = `PerplexityBot`, `Googlebot`, `Bingbot` (search/general indexers, kept separate from both `Retrieval` and `Training`).
  2. Implement `canonical_page_path(path, kind)`: `/index.md` -> `/`, `/blog/post/index.md` -> `/blog/post`, `/blog/post.md` -> `/blog/post`, preserve `/llms.txt` as site-level index (never folded into `/`), strip trailing `/` except `/`.
  3. Implement causal day-ordered `cited_likely_max`: bucket by `day`, matching a direct human visit on day `d` only against unconsumed verified retrieval reads on day `d` or `d-1` using civil-date arithmetic (handling month/year boundaries like `2026-12-01` -> `2026-11-30`; upper bound, never double-counted or matched backward across future days).
  4. Apply `RatioStatus::BelowFloor { min_retrieval: 5 }` whenever `verified_retrieval < 5`.
- **Done-when:** Unit tests verify `Retrieval` vs. `Training` vs. `Unknown` mapping for all 11 products, `.md` twin folding edge cases, `BelowFloor` at `n < 5`, `Claimed` quarantine exclusion, and chronological day `d / d-1` bounds (including month/year rollovers and Day 1 direct visit ignoring Day 14 retrieval), with all files `< 5,000` chars.

### Task 2: Zero-Migration Worker Endpoint (`GET /api/v1/citations`)
- **Environment:** Read `src/read.rs`, `src/read/counts.rs`, `src/auth.rs`, `src/days.rs`. Write `src/read/citations.rs` (new) and register route in `src/read.rs`.
- **Process:**
  1. Wire `/api/v1/citations` behind `TokenScope::Read` (enforced centrally by `read_api` before route dispatch).
  2. Run two bounded aggregate queries (`days` clamped `1..=90`, default `14`; `limit` clamped `1..=200`, default `50`; `hits` fetches `days + 1` days via `day_before(days)` so visits on the first day of the window still have their `d-1` retrieval lookback, while aggregated hit counts cover only the requested `days` window starting at `day_before(days - 1)`):
     - `SELECT day, path, kind, audience, operator, product, SUM(n) AS n FROM hits WHERE day >= ?1 AND audience IN ('verified-agent','claimed-agent') GROUP BY day, path, kind, audience, operator, product`
     - `SELECT day, path, ref, referrer_host, SUM(n) AS n FROM visits WHERE day >= ?1 GROUP BY day, path, ref, referrer_host`
  3. Join in Worker RAM via Task 1's pure calculator, and emit a factual `note` when `verified_retrieval == 0 && cited_confirmed > 0` (`CORS-only mode: edge AI reads require Cloudflare proxy`).
- **Done-when:** `401`/`403` auth remains enforced centrally by `read_api` (covered by existing `src/auth/policy.rs` tests), and native `cargo test` passes covering pure query-param clamping, `?state=` parsing/`400`, join math (including `d-1` lookback on the first window day), and CORS-only detection note (no `worker::D1Database` mocking required); `src/read.rs` + `src/read/citations.rs` stay `< 5,000` chars.

### Task 3: Opt-In Provenance (`?meta=1` / `--meta`) & Thin `--state` Filter
- **Environment:** Read `ranges/SOURCES.md`, `src/ranges.rs`, `src/types/citation.rs`, `src/read/citations.rs`. Edit `src/types/citation.rs` and `src/read/citations.rs`.
- **Process:**
  1. Define `AttributionLedgerMeta` (`ranges_vintage`, `edge_proxy_active`, `twin_paths_folded`, `causal_lag_days`, `claimed_quarantined`).
  2. Omit `meta` (`#[serde(skip_serializing_if = "Option::is_none")]`) from default `/api/v1/citations` responses to avoid routine tokenmaxxing; populate it only when `?meta=1` (or sponsor export) is requested.
  3. Add optional `?state=<citation-state>` query param applying a simple `rows.retain(|r| r.state == target)` filter (invalid values -> HTTP `400`; strictly no recommendation prose engine).
- **Done-when:** Unit tests assert `meta` is absent by default, present with accurate counts when `?meta=1` is passed, `?state=zero-click-absorption` filters accurately, and invalid `?state=` returns `400`.

### Task 4: CLI Surface (`kokumi citations` + `kokumi agents --cited --by-page`)
- **Environment:** Read `cli/src/domain/{citations,agents,command,envelope,budget,flags,handlers,registry,skill,contract}.rs`, `cli/src/ports/mod.rs`, `cli/src/adapters/http_curl.rs`, `cli/tests/post_and_agents.rs`. Write/edit `cli/src/domain/citations.rs` (split if near 5k), `command.rs`, `flags*.rs`, `handlers*.rs`, `registry.rs` (bump command count test from `15` to `16`), `skill*.rs`, `cli/src/ports/mod.rs` (`ApiPort`), `cli/src/adapters/http_curl.rs`, and test fakes/assertions in `cli/tests/`.
- **Process:**
  1. Call `/api/v1/citations` via `ApiPort` as the single source of truth for `kokumi citations` and `kokumi agents --cited --by-page` (`--since yesterday|7d|YYYY-MM-DD`, `--state`, `--meta`, `--budget`, `--format json|markdown`).
  2. Wrap every `canonical_path` and untrusted engine/tag string in `sanitize_untrusted` (`{"untrusted": "..."}`); enforce `--budget` truncation via `SuccessEnvelope.omitted` (`OmittedSummary` + `next` command), matching `kokumi moved --budget`.
  3. Auto-include `--meta` query when `--format markdown` (sponsor-ready export) is requested; register command & flags in `registry.rs` (bumping `assert_eq!(p.commands.len(), 16)`) and read skill output.
- **Done-when:** `cargo test --manifest-path cli/Cargo.toml` verifies `{"untrusted": "..."}` path quarantine, `--since`, `--state`, `--meta` opt-in vs. default omission, `--budget` trimming via `SuccessEnvelope.omitted`, `--format markdown` zero-em-dash output, and updated `registry.rs` command count (`16`).

### Task 5: Dashboard Per-Page Read-vs-Cited Ledger
- **Environment:** Read `dashboard/server/{source,load}.ts`, `dashboard/worker/index.ts`, `dashboard/src/lib/{aggregate,agent-ledger}.ts`, `dashboard/src/components/{agent-panel,agent-ledger-parts}.tsx`, `dashboard/fixtures/`. Write `dashboard/src/lib/citations.ts` (new), `dashboard/src/components/citation-ledger.tsx` (new), update `source.ts`, `load.ts`, `worker/index.ts`, `aggregate.ts`, and `agent-panel.tsx`.
- **Process:**
  1. Fetch `/api/v1/citations?days=<N>&meta=1` alongside existing panel requests in `dashboard/server/source.ts` (tolerating `404` from older Workers cleanly with a non-fatal state `{ status: "unsupported", note: "Worker predates /api/v1/citations; redeploy Worker to enable per-page ledger." }`), and wire fixture fallback in both `dashboard/server/load.ts` and `dashboard/worker/index.ts` (static JSON import).
  2. Render a sharp `0px` CSS Grid `Per-Page Read vs. Cited` table + `< md` mobile cards inside `AgentPanel` (`tabular-nums`, zero eyebrows) showing canonical page (`page + .md` folded tooltip/detail), `Retrieval`, `Training`, `Cited Confirmed`, `Cited Likely (max)`, `Ratio`, `CitationState` badge, and quarantined `Claimed` counts kept separate.
  3. Add client-side `CitationState` filter control so operators can isolate `ZeroClickAbsorption` or `CitedConverting` rows without extra API round-trips.
- **Done-when:** Dashboard tests cover live hydration, `404` older-Worker fallback, state filtering, separated Verified/Claimed/Training rendering, and `0px`/contrast/mobile layout (`1440px` & `375px`).

### Task 6: Sponsor-Safe Proof Export & Cross-Runtime Contract Fixture
- **Environment:** Read `dashboard/src/lib/proof-export.ts`, `dashboard/server/{proof-export.test.ts,cli-parity.test.ts,load.ts}`, `dashboard/worker/index.ts`, `dashboard/src/lib/cli-parity.ts`. Write `dashboard/fixtures/citations.json` (new), wire it into `load.ts` and `worker/index.ts`, update `proof-export.ts`, `cli-parity.ts`, and parity/Rust fixture deserialization tests.
- **Process:**
  1. Create deterministic `dashboard/fixtures/citations.json` covering all `CitationState` and `RatioStatus` variants plus `AttributionLedgerMeta`, and wire it into both `dashboard/server/load.ts` (Node/Bun dev) and `dashboard/worker/index.ts` (static JSON import for Cloudflare Worker).
  2. Add `formatCitationsMarkdown` in `proof-export.ts` (stamping `ranges_vintage`, `twin_paths_folded`, `claimed_quarantined`, zero em dashes) + Markdown/JSON `CopyProofButton` inside `CitationLedger`.
  3. Wire `cli-parity.test.ts` and Rust unit tests (`src/` + `cli/`) against `dashboard/fixtures/citations.json` so `/api/v1/citations`, CLI, and Dashboard stay locked to one shared schema; update `cli-parity.ts` command hint (`kokumi citations --since <days>d`).
- **Done-when:** Rust (`src/` + `cli/`) and Bun (`dashboard/`) tests deserialize the exact same `citations.json` fixture; `proof-export.test.ts` and `cli-parity.test.ts` pass with zero em dashes and zero leaked tokens.

### Task 7: Marketing Site Registry, Docs & Copy Sync
- **Environment:** Read `site/src/content/{features.ts,ai-traffic.ts,ai-traffic-text.ts,ai-traffic-more.ts,ai-traffic.test.ts,codex-api-core.ts,codex-cli-read.ts}`, `site/src/content/features.test.ts`. Update those files cleanly (< 5k chars each, zero em dashes).
- **Process:**
  1. Flip `ai-traffic` in `site/src/content/features.ts` from `"partial"` to `"live"` and update its `statusNote` to accurately describe `GET /api/v1/citations`, `kokumi citations`, and the Dashboard per-page ledger.
  2. Update `/features/ai-traffic` copy (`ai-traffic.ts` / `ai-traffic-text.ts` / `ai-traffic-more.ts`) and `ai-traffic.test.ts` (updating `"partial"` / `"not built"` assertions to `"live"`) using the verified Be/Do/Have copy framing (`Training Harvest` vs. `Live Retrieval` vs. `Confirmed Referrals`, one-click sponsor exports, `.md` twin rollup) without dropping existing route tests.
  3. Add `/api/v1/citations` to `codex-api-core.ts` and `kokumi citations` to `codex-cli-read.ts`.
- **Done-when:** All `site/` unit tests (`features.test.ts`, `ai-traffic.test.ts`, `docs-facts.test.ts`, `docs-pages.test.ts`, `page-copy.test.ts`, `scannability.test.ts`, `links.test.ts`, `real-routes.test.ts`), `site` build, `lint:css`, `lint:font`, `lint:contrast`, and `bun tools/file-size.ts` exit `0`.
