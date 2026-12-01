# Mission: Self-Hosted Operator Dashboard (`dashboard/`: `[SPIKE]` -> `[LIVE]`) (`2026-12-01`)

> Grounded in [kokumi-jbtd-grid.md](file:///home/mpb/dev/projects/kokumi/notes/kokumi-jbtd-grid.md), [dashboard-live-2026-12-01-sharpened.md](file:///home/mpb/dev/projects/kokumi/notes/missions/dashboard-live-2026-12-01-sharpened.md), [dashboard-live-2026-12-01-value.md](file:///home/mpb/dev/projects/kokumi/notes/missions/dashboard-live-2026-12-01-value.md), and [dashboard-live-2026-12-01-ladder.md](file:///home/mpb/dev/projects/kokumi/notes/missions/dashboard-live-2026-12-01-ladder.md). *(All 9 tasks kept.)*

## Mission Guardrails & Verification Gate
- **Architecture & Style:** `bun` only (`npm`/`yarn`/`npx` unused); CSS Grid over Flexbox; sharp `0px` corners (`rounded-full` only on 6-8px dots); `Sora` headings + `Geist` body + tabular mono; explicit state machines + discriminated unions; deep hexagonal modules (`src/lib/`, `server/`, `components/`, `worker/`) under `5,000` chars per source/test file (`bun tools/file-size.ts`, excluding UI primitives); zero eyebrows; zero em dashes; Visual QA via `seat` + `Rotunda` (no Playwright).
- **Scope Boundary:** Hydrate strictly from shipped read routes (`src/read/{counts,posts,health,privacy}.rs`) + `dashboard/fixtures/`. Never leak `KOKUMI_READ_TOKEN` to browsers. Out of scope for this mission: multi-site federation, conversion joins, and public share links.
- **Verification Gate:** `bun run --cwd site lint:css` + `lint:font` + `lint:contrast`; `bun test --cwd dashboard`; `bun run --cwd dashboard build`; `bun tools/file-size.ts` (`0` new/edited files over `5,000` chars); `seat` + `Rotunda` QA at `1440px` and `375px` (`0` overflow, interactive tabs/filters/exporters/CLI bar).

---

## Decomposed Tasks (Items 1-9)

### Task 1: Full Live Worker Hydration (`counts` + `posts` + `health` + `privacy`)
- **Environment:** Read `dashboard/server/source.ts`, `worker/index.ts`, `src/lib/{aggregate,post}.ts`, `src/read/{posts,health,privacy}.rs`. Write `source.ts`, `worker/index.ts`, `aggregate.ts` (extract helpers if >4.5k; now `4,077`), `post.ts`, `server/post-live.test.ts`.
- **Process:**
  1. Fetch `/api/v1/counts`, `/api/v1/posts`, `/api/v1/health` (`canary`, `limits`), and `/api/v1/privacy` (`config`, `rows`) in parallel server-side with `Authorization: Bearer ${token}`.
  2. Normalize `published_at` -> `publishedAt` cleanly alongside camelCase fixtures; degrade with non-fatal notes if `posts`/`health`/`privacy` fail while `counts` succeeds; provide honest fixture defaults for `health` and `privacy` when `forceFixture` or token is empty.
- **Done-when:** Tests verify parallel live fetches, `published_at` mapping, partial degradation, fixture fallback, and zero token leakage in JSON responses.

### Task 2: Configurable Self-Host Deploy & Bun Tooling Cleanup
- **Environment:** Read `dashboard/package.json`, `wrangler.jsonc`, `worker/index.ts`, `src/lib/format.ts`, `components/post-table.tsx`. Write those files and delete `dashboard/package-lock.json`.
- **Process:**
  1. Delete `dashboard/package-lock.json` cleanly beside `bun.lock` so `dashboard/` is 100% bun-only.
  2. Replace hardcoded `mackenziebowes.com` and `America/Vancouver` with env-driven `KOKUMI_SITE`, `KOKUMI_ORIGIN`, and optional `KOKUMI_TIMEZONE` (default `"UTC"`), returning explicit config errors if `KOKUMI_ORIGIN` is missing in live mode.
  3. Rename `dashboard/package.json` `test` script to `bun test ...`, add `deploy` (`bunx wrangler deploy`), and update `wrangler.jsonc` comments to `bunx wrangler secret put KOKUMI_READ_TOKEN`.
- **Done-when:** `dashboard/package-lock.json` is deleted; `bun test --cwd dashboard` and `build` pass with zero `npx`, `node --experimental-strip-types`, or hardcoded `America/Vancouver`.

### Task 3: Kokumi Sharp `0px` Layered CSS Grid Chrome & Shell Split
- **Environment:** Read `site/src/styles/{tokens,surfaces}.css`, `site/src/domain/css-architecture.ts`, `tools/lint-css.ts`, `dashboard/src/index.css`, `components/{dashboard,section-cards,what-moved-strip,site-header,data-table}.tsx`. Write `index.css`, split `dashboard.tsx` (`4,924` chars) into thin `dashboard.tsx` + `dashboard-shell.tsx` + `dashboard-views.tsx`, update `section-cards.tsx`, `what-moved-strip.tsx`, `site-header.tsx`, `tools/lint-css.ts`, `site/src/domain/css-architecture.ts` (+ test).
- **Process:**
  1. Split `dashboard.tsx` (`4,924` chars) into a thin data shell + `dashboard-shell.tsx` + `dashboard-views.tsx` first so Tasks 4-9 work cleanly in parallel under the `5,000`-char ceiling (splitting `data-table.tsx` if needed).
  2. Replace shadcn `SidebarProvider` / `AppSidebar` and `rounded-xl` gradient cards with a sharp `0px` CSS Grid Washi/Basalt telemetry layout (`--radius: 0px`, `Sora`, `Geist`, tabular mono, `>= 12px`).
  3. Layer `dashboard/src/index.css` inside `@layer base` / `@layer components` using `--surface-*` tokens, add the directory `"dashboard/src"` (NOT a file path, since `tools/lint-css.ts` uses `readdirSync`) to `scanCssArchitecture`, and add a mechanical sharp-corner check in `tools/lint-css.ts` scanning `dashboard/src` `.tsx` files (excluding `components/ui/**`) for `rounded-(md|lg|xl|2xl)`.
- **Done-when:** `lint:css` (enforcing both layered CSS and zero rounded container classes outside `components/ui/**`), `lint:font`, and `lint:contrast` pass across `site/` and `dashboard/`, and `dashboard.tsx` is split well below `5,000` chars.

### Task 4: Exception-First Health & Quota Fuse Banner
- **Environment:** Read `src/read/health.rs`, `src/limits.rs`, `dashboard/src/lib/what-moved.ts`, `components/dashboard-shell.tsx`. Write `src/lib/health-alert.ts` (new), `server/health-alert.test.ts` (new), `components/health-banner.tsx` (new), `components/dashboard-shell.tsx`.
- **Process:**
  1. Build a discriminated-union evaluator (`{ state: "ok" } | { state: "warn" | "alert"; reasons: HealthReason[] }`) inspecting `canary.ok`, reading the Worker's own `limits.level` (`Ok | NearLimit | LimitReached`, computed at 75% / 95% in `src/limits.rs` - do NOT re-derive thresholds), and detecting completed-day beacon drops >= 50% below median.
  2. Render a calm one-line readout when `ok`, expanding to a sharp Basalt/Vermilion banner on `warn` or `alert`.
- **Done-when:** Unit tests verify `ok`, `canary_fail`, `limits.level` (`NearLimit` / `LimitReached`), and completed-day beacon-drop states (verifying the `2026-11-25` fixture dip in tests); banner is quiet when healthy and readable on alert.

### Task 5: Segregated Verified vs Claimed AI & `.md` Twin Panel (`AgentPanel`)
- **Environment:** Read `components/agent-panel.tsx` (`4,185` chars), `src/lib/{aggregate,breakdown}.ts`, `fixtures/counts14.json`. Write `src/lib/agent-ledger.ts` (new), `components/agent-panel.tsx`, `components/agent-ledger-parts.tsx` (split as needed for `< 5k`), `server/aggregate.test.ts`.
- **Process:**
  1. Partition `AgentPanel` structurally into `IP-Verified (Published CIDR)` vs `Claimed (User-Agent Only)` Grid sections instead of one mixed chart.
  2. Aggregate `.html` (`page`) vs `.md` (`twin`) vs `/llms.txt` edge reads from `edge[].kind`, and show `unconfirmed-browser` + `unrecognised` totals inside a secondary quarantine box.
- **Done-when:** Verified and Claimed crawlers stay strictly separated; content-kind sums and quarantined totals match fixture/live payloads in unit tests.

### Task 6: Live Privacy Audit View (`/api/v1/privacy`) & Honest Scope Disclosure
- **Environment:** Read `src/read/privacy.rs`, `src/privacy.rs`, `components/{dashboard-views,data-table}.tsx`. Write `components/privacy-panel.tsx` (new), `components/dashboard-views.tsx` (and `data-table.tsx` if kept).
- **Process:**
  1. Add `"privacy"` to `DetailView` (`"pages" | "sources" | "agents" | "privacy"`) with `?view=privacy` sync.
  2. Render live `/api/v1/privacy` `config` + stored-vs-omitted `rows` in sharp desktop tables and `< md` mobile cards, alongside a factual scope note (`multi-site`, `conversion joins`, `share links` not included in this mission).
- **Done-when:** Privacy view renders cleanly at `1440px` and `375px` with zero clipping and full AA contrast.

### Task 7: Interactive Cross-Filtering & Mobile-Safe Post Scorecards
- **Environment:** Read `components/{chart-area-interactive,page-table,source-list,post-table}.tsx` (`post-table.tsx` is `4,037` chars). Write `src/lib/board-filter.ts` (new), `server/board-filter.test.ts` (new), `components/dashboard-shell.tsx`, `components/post-table.tsx`, `components/post-cards-mobile.tsx` (new).
- **Process:**
  1. Add explicit filter state (`{ kind: "none" } | { kind: "day"; day: string } | { kind: "path"; path: string } | { kind: "source"; source: string }`) with toggle-off on re-click, sharp `Reset filter` chip, and `?days=&view=` sync.
  2. Add `< md` stacked cards (`post-cards-mobile.tsx`) showing Day 1 / Day 7 / Day 30 checkpoints (`counted` vs `outside` vs `0`) cleanly.
- **Done-when:** Filter reducer/slice unit tests pass; mobile (`375px`) `PostTable` cards and cross-filtering show zero overflow in `seat` / `Rotunda` QA.

### Task 8: One-Click Alibi & Proof Exporters (Copy Markdown / JSON)
- **Environment:** Read `components/{what-moved-strip,agent-panel,privacy-panel}.tsx`. Write `src/lib/proof-export.ts` (new), `server/proof-export.test.ts` (new), `components/copy-proof-button.tsx` (new), plus wire into `WhatMovedStrip`, `AgentPanel`, and `PrivacyPanel` (keeping every file `< 5k`).
- **Process:**
  1. Write deterministic pure formatters (`formatWhatMovedMarkdown`, `formatSponsorAiMarkdown`, `formatPrivacyAuditMarkdown`, zero em dashes).
  2. Build sharp `CopyProofButton` with `idle | copied | failed` state machine and `1800ms` auto-reset.
- **Done-when:** Unit tests assert deterministic zero-em-dash Markdown and zero leaked tokens; copy feedback resets cleanly in QA.

### Task 9: Contextual CLI Parity Strip (`kokumi` Mirror)
- **Environment:** Read `cli/src/domain/{registry,post}.rs`, `site/src/content/codex-cli-read.ts`, `components/dashboard-shell.tsx`. Write `src/lib/cli-parity.ts` (new), `server/cli-parity.test.ts` (new), `components/cli-parity-bar.tsx` (new), `components/dashboard-shell.tsx`.
- **Process:**
  1. Map `(days, view, filter)` deterministically to real shipped `kokumi` commands:
     - Default / `day` filter: `kokumi moved --since <days>d --budget 2k` (or `--since <day>`).
     - `path` filter in `board.posts`: `kokumi post <path>` (`cli/src/domain/post.rs` accepts full path or slug against `/api/v1/posts`).
     - `path` filter NOT in `board.posts`, or `source` filter: show `"No direct CLI filter for this slice"` beside `kokumi moved --since <days>d --budget 2k` (zero invented flags).
     - `agents` view -> `kokumi agents --cited --since <days>d`; `privacy` view -> `kokumi privacy --table`; active health alert -> `kokumi health`.
  2. Render a compact sharp Basalt footer bar with one-click copy.
- **Done-when:** Unit tests verify all `(days, view, filter)` mappings (including fallback notice for `source`/non-post paths); bar fits cleanly at `1440px` and `375px`.
