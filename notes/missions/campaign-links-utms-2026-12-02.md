# Mission: Campaign Links (/go/<channel>/<slug>) & Full UTMs (`campaign-links`: `partial` -> `live`) (`2026-12-02`)

> Grounded in [campaign-links-utms-jbtd.md](../features/campaign-links-utms-jbtd.md) and [campaign-links-utms-ladders.md](../features/campaign-links-utms-ladders.md). *(All 8 tasks kept, including polyglot `.pt` contract generation and zero-cookie `_k` URL scrubbing.)*

## Mission Guardrails & Verification Gate
- **Invariants (`AGENTS.md` + Kokumi):** `bun` only (never `npm`, `yarn`, `pnpm`); hexagonal domain/ports/adapters; discriminated unions; explicit state machines; CSS Grid over Flexbox; `0px` corners; `Sora` headings + `Geist` body + tabular monospace telemetry; zero UI eyebrows; zero em dashes in `site/src/` and proof exports.
- **File-Size Limit:** Every new/edited product source and test file `< 5,000` chars (`bun tools/file-size.ts`; split cleanly rather than crossing 5k).
- **Security & Privacy:** Zero cookies (`RAW_IP_OPT_IN=false`). Validate `RedirectTarget` (`RelativePath` starting `/`, never `//`, or `AllowlistedOriginUrl` matching `ALLOWED_ORIGINS`) at **both** `POST /api/v1/campaigns` and `/go/` redirect time (reject `//evil.com`, `javascript:`, CRLF, unallowlisted hosts). Isolate preview bots (`Twitterbot`, `Slackbot-LinkExpanding`, `Discordbot`, `LinkedInBot`, `WhatsApp`, `facebookexternalhit`) into `preview_bots`, never `edge_clicks`. Return `Cache-Control: no-store, private` + `X-Robots-Tag: noindex` on `/go/` 302s. Wrap untrusted strings in `{"untrusted": "..."}` in CLI JSON; never leak `KOKUMI_READ_TOKEN`.
- **Polyglot Contract:** Author `contracts/campaigns.pt` via `platonic-types` (`~/.local/bin/platonic emit|check`; fallback `cargo run --manifest-path ~/dev/products/mbsi/platonic-types/Cargo.toml -- ...`), never hand-edit generated files, and test `assets/visit.js`, `src/`, `cli/`, `dashboard/`, and SQL against `vectors/golden.json`.
- **Verification Gate:** `platonic check` + `cargo test` + `cargo test --manifest-path cli/Cargo.toml` + `bun test --cwd dashboard` + `bun run --cwd dashboard build` + `bun test --cwd site` + `bun run --cwd site build` + `bun run --cwd site lint:css` + `lint:font` + `lint:contrast` + `bun tools/file-size.ts` + headless Chromium `1440px`/`375px` (`dashboard/` + `/features/campaign-links`, zero Playwright).

---

## Decomposed Tasks (Items 1-8)

### Task 1: Polyglot `.pt` Contract, Migration & Pure Rust Campaign Domain
- **Environment:** Read `platonic-types` (`SKILL.md`, `references/{grammar,targets,migrations}.md`), `schema.sql`, `migrations/2026-12-02-goals-idempotency.sql`, `src/types.rs`, `src/classify.rs`, `src/classify/referrer.rs`, `src/page/cors.rs`. Write `contracts/campaigns.pt`, generate `contracts/generated/campaigns/{rust,ts,sql,vectors}`, update `schema.sql`, write `migrations/2026-12-02-campaigns.sql`, `src/types/campaign.rs` (export in `src/types.rs`), `src/classify/preview.rs` (export in `src/classify.rs`).
- **Process:**
  1. Model `LinkStatus` (`Active | Archived`), `RedirectTarget` (`RelativePath | AllowlistedOriginUrl`), `RedirectCaller` (`HumanClick | LinkPreviewBot | VerifiedCrawler`), normalized `UtmTuple` (`<= 40` chars, `[a-z0-9._-]`, lowercase, trimmed; `utm_term` parsed & bounded but omitted from `campaign_hits` PK), `CampaignLink`, and `CampaignHitRow` in `contracts/campaigns.pt`; run `platonic emit`.
  2. Sync `schema.sql` and idempotent `migrations/2026-12-02-campaigns.sql`: `campaign_links` PK `(channel, slug)` with `status CHECK ('active','archived')`; `campaign_hits` PK `(day, path, link_key, utm_source, utm_medium, utm_campaign, utm_content)` storing `edge_clicks`, `preview_bots`, `beacon_visits`.
  3. Implement pure `validate_redirect_target(raw, allowed_origins)` and `classify_redirect_caller(ua, verified_agent)` with zero `worker` dependencies.
- **Done-when:** `platonic check` exits `0`; native `cargo test` passes open-redirect rejection (`//evil.com`, `javascript:`, CRLF, unallowlisted origin), UTM normalization/bounds, preview-bot classification, and `vectors/golden.json` round-trip; `schema.sql` matches migration; all files `< 5,000` chars.

### Task 2: Edge Redirector (`GET /go/:channel/:slug`) with Preview Isolation & `_k`
- **Environment:** Read `src/lib.rs`, `src/classify.rs`, `src/store.rs`, `src/limits.rs`. Write `src/go.rs` (new) and wire in `src/lib.rs`.
- **Process:**
  1. Match `GET /go/<channel>/<slug>` in `src/lib.rs` (`[a-z0-9_-]{1,40}` per segment). Query active row from `campaign_links`.
  2. If missing (or table absent), fall through to `serve(req, &env, &path)` so static `ASSETS` under `/go/` never break.
  3. On match, re-validate `target_path` via `validate_redirect_target`, classify caller (`HumanClick` vs `LinkPreviewBot`), `ctx.wait_until` upsert `campaign_hits` (`edge_clicks + 1` or `preview_bots + 1`, calling `limits::note_write_failure` on error), and return `302` with `Cache-Control: no-store, private`, `X-Robots-Tag: noindex`, and `Location` appending ephemeral `?_k=<channel>/<slug>` (or `&_k=...`, keeping query & `#hash`; zero cookies).
- **Done-when:** Native `cargo test` verifies pure `Location` builder (query + `#hash` + `_k`), dual-check rejection, preview vs human bucket, and `ASSETS` fallthrough (no `worker::D1Database` mocking needed); files `< 5,000` chars.

### Task 3: Cookie-Free `visit.js` 5-Field UTMs, `history.replaceState` & `/api/hit`
- **Environment:** Read `assets/visit.js`, `src/page.rs`, `src/page/store.rs`, `src/types.rs`. Update `assets/visit.js`, `src/page.rs`, `src/page/store.rs`; write `dashboard/server/visit-contract.test.ts`.
- **Process:**
  1. In `assets/visit.js`, read `_k` and `utm_{source,medium,campaign,content,term}` (keeping `ref: q.get("ref") || q.get("utm_source") || ""`), attach non-empty fields to `/api/hit`, and scrub `_k` immediately with `history.replaceState(null, "", cleanedUrl)` preserving other query params and `location.hash` (zero cookies).
  2. In `src/page.rs` + `src/page/store.rs`, parse/normalize `_k` and UTMs via Task 1's parser; upsert `campaign_hits` (`beacon_visits + 1`) when present, tolerating missing `campaign_hits` table on unmigrated DBs.
- **Done-when:** `visit-contract.test.ts` runs real `assets/visit.js` across (a) `?_k=x/launch&foo=1#sec` (`_k` scrubbed, `foo=1#sec` kept, `_k` sent), (b) 5-field UTMs, (c) `?ref=`/`?utm_source=` precedence, and (d) blank/whitespace inputs, matching `vectors/golden.json` and Rust tests; files `< 5,000` chars.

### Task 4: Worker APIs (`GET /api/v1/campaigns` & `POST /api/v1/campaigns`)
- **Environment:** Read `src/read.rs`, `src/read/citations.rs`, `src/write.rs`, `src/write/goals.rs`, `src/days.rs`. Write `src/read/campaigns.rs`, `src/write/campaigns.rs`; register in `src/read.rs` and `src/write.rs`.
- **Process:**
  1. `POST /api/v1/campaigns` in `src/write.rs` (behind `TokenScope::Write` + `idempotency_keys`): validate `channel`, `slug`, `target_path` (against `ALLOWED_ORIGINS`), UTMs, and `status` (`active|archived`), upsert `campaign_links`, returning `200` JSON or `400`.
  2. `GET /api/v1/campaigns` in `src/read.rs` (behind `TokenScope::Read`): clamp `days` `1..=90` (default `14`), `limit` `1..=200` (default `50`), optional `?channel=`/`?campaign=`; return `links` and aggregated `campaigns` rows (`edge_clicks`, `preview_bots`, `beacon_visits`, null-safe `landing_rate`, never `NaN`/`Infinity`).
- **Done-when:** Native `cargo test` covers `POST` validation/`400` and archiving, `GET` clamping, filters, and `landing_rate` edge cases (`0` clicks, `beacon > edge`), with auth verified via `src/auth/policy.rs`; files `< 5,000` chars.

### Task 5: CLI Surface (`kokumi campaigns` & `kokumi link add|list|archive`)
- **Environment:** Read `cli/src/ports/mod.rs`, `cli/src/adapters/http_curl.rs`, `cli/src/domain/{command,parse,flags*,handlers*,registry_read,registry_onboard,registry,skill*,envelope,budget}.rs`, `cli/tests/`. Write `cli/src/domain/{campaigns,handlers_campaigns}.rs`; update `ports/mod.rs`, `adapters/http_curl.rs`, `command.rs`, `parse.rs`, `flags*.rs`, `registry_read.rs`, `registry_onboard.rs`, `registry.rs` (`16` -> `20`), `skill*.rs`, and `cli/tests/`.
- **Process:**
  1. Add `kokumi campaigns --since yesterday|7d|YYYY-MM-DD [--channel <ch>] [--campaign <c>] [--budget <n>] [--format json|markdown]` using `--since` and `SuccessEnvelope.omitted` (`OmittedSummary` + `next`).
  2. Add `kokumi link add <channel>/<slug> --target <path> [--utm-source ...] [--utm-medium ...] [--utm-campaign ...] [--utm-content ...] [--utm-term ...] [--dry-run] [--idempotency-key <key>]`, `kokumi link list`, and `kokumi link archive <channel>/<slug> [--dry-run] [--idempotency-key <key>]`.
  3. Wrap user-entered strings (`channel`, `slug`, `target_path`, UTMs) in `sanitize_untrusted` (`{"untrusted": "..."}`); keep Markdown zero-em-dash.
- **Done-when:** `cargo test --manifest-path cli/Cargo.toml` passes quarantine, `--since`, `--budget` (`OmittedSummary`), `--dry-run`, `--idempotency-key`, `403` handover handling, zero-em-dash Markdown, and `registry.rs` count (`20`); files `< 5,000` chars.

### Task 6: Dashboard Campaigns & Funnel Drop-Off View
- **Environment:** Read `dashboard/server/{source,source-feeds,load}.ts`, `dashboard/worker/index.ts`, `dashboard/src/lib/{aggregate,views,cli-parity}.ts`, `dashboard/src/components/{dashboard-views,dashboard-shell}.tsx`. Write `dashboard/src/lib/campaigns.ts`, `dashboard/src/components/campaigns-panel.tsx`; update `views.ts`, `source.ts`, `source-feeds.ts`, `aggregate.ts`, `cli-parity.ts`, and `dashboard-views.tsx`.
- **Process:**
  1. Fetch `/api/v1/campaigns?days=<N>` in `source.ts` (handling `404` on older Workers via `{ status: "unsupported", note: "Worker predates /api/v1/campaigns; redeploy Worker to enable campaign links." }`).
  2. Add `"campaigns"` to `DetailView` (`views.ts`) and render a `0px` CSS Grid `CampaignsPanel` (`tabular-nums`, zero eyebrows, `< md` mobile cards) showing `/go/<channel>/<slug>` and organic UTMs, separated `Edge Clicks` / `Preview Bots` / `Beacon Landings` / `Landing Rate`, mobile drop-off flag (`edge_clicks >= 5`, rate `< 65%`), and channel/campaign filter.
  3. Map `state.view === "campaigns"` in `cli-parity.ts` to `kokumi campaigns --since ${state.days}d`.
- **Done-when:** `bun test --cwd dashboard` and `dashboard` build verify live hydration, `404` fallback, preview isolation, drop-off alert, CLI parity, and `1440px`/`375px` layout; files `< 5,000` chars.

### Task 7: Proof Export & Cross-Runtime Contract Fixture (`campaigns.json`)
- **Environment:** Read `dashboard/fixtures/citations.json`, `dashboard/src/lib/proof-export.ts`, `dashboard/server/{proof-export.test.ts,cli-parity.test.ts,load.ts}`, `dashboard/worker/index.ts`. Write `dashboard/fixtures/campaigns.json`, wire into `load.ts` and `worker/index.ts` (static JSON import), update `proof-export.ts` and parity/Rust fixture tests.
- **Process:** Create deterministic `dashboard/fixtures/campaigns.json` covering active/archived `/go/` links, organic 5-field UTMs, `preview_bots`, and a mobile drop-off row; wire into `load.ts` and `worker/index.ts`; add `formatCampaignsMarkdown` in `proof-export.ts` (zero em dashes) + `CopyProofButton`; verify Rust (`src/` + `cli/`) and Bun (`dashboard/`) deserialize the exact same `campaigns.json`.
- **Done-when:** `cargo test`, `cargo test --manifest-path cli/Cargo.toml`, `proof-export.test.ts`, and `cli-parity.test.ts` pass against `campaigns.json` with zero em dashes and zero leaked tokens.

### Task 8: Marketing Site Registry, Codex Docs & `/features/campaign-links` Sync
- **Environment:** Read `site/src/content/{features.ts,pages/features-campaign-links.ts,codex-api-core.ts,codex-api-write.ts,codex-cli-read.ts,codex-cli-setup.ts,vs-ga.ts,vs-plausible.ts,vs-umami.ts}`, `site/src/content/features.test.ts`. Update cleanly (`< 5,000` chars each, zero em dashes).
- **Process:**
  1. Flip `campaign-links` in `site/src/content/features.ts` from `"partial"` to `"live"` and update `statusNote`.
  2. Rewrite `site/src/content/pages/features-campaign-links.ts` with Be/Do/Have framing: first-party `/go/<channel>/<slug>`, 5-field UTMs, preview-bot isolation, cookie-free `_k` scrubbing (`history.replaceState`), and edge-vs-beacon drop-off detection.
  3. Add `GET /api/v1/campaigns` (`codex-api-core.ts`), `POST /api/v1/campaigns` (`codex-api-write.ts`), `kokumi campaigns` (`codex-cli-read.ts`), `kokumi link add|list|archive` (`codex-cli-setup.ts`), and sync `vs-{ga,plausible,umami}.ts`.
- **Done-when:** All `site/` unit tests, `bun run --cwd site build`, `lint:css`, `lint:font`, `lint:contrast`, and `bun tools/file-size.ts` exit `0`.
