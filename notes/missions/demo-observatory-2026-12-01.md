# Mission: `/demo` Epistemic Observatory (`2026-12-01`)

> Grounded in [kokumi-jbtd-grid.md](file:///home/mpb/dev/projects/kokumi/notes/kokumi-jbtd-grid.md), [demo-observatory-2026-12-01-sharpened.md](file:///home/mpb/dev/projects/kokumi/notes/missions/demo-observatory-2026-12-01-sharpened.md), [demo-observatory-2026-12-01-value.md](file:///home/mpb/dev/projects/kokumi/notes/missions/demo-observatory-2026-12-01-value.md), and [demo-observatory-2026-12-01-ladder.md](file:///home/mpb/dev/projects/kokumi/notes/missions/demo-observatory-2026-12-01-ladder.md). *(Task 9 culled by user.)*

## Mission Guardrails & Final Verification Gate
- **Architecture & Style:** `bun` only (never `npm`/`yarn`/`pnpm`); CSS Grid over Flexbox; sharp `0px` corners (zero `rounded-2xl`/`rounded-xl`/`rounded-lg`/`rounded-md`, keeping `rounded-full` only on tiny 6-8px status dots); `Sora` display headings + `Geist` body + tabular mono telemetry; explicit domain state machines + discriminated unions; hexagonal split (`domain/`, `ports/`, `adapters/`); `< 5,000` chars per source and test file (`bun tools/file-size.ts`); zero eyebrows; zero em dashes; no Playwright (Chromium/browser subagent only).
- **Reality Discipline:** Run strictly on the anonymized 14-day `mackenziebowes.com` fixture (`dashboard/fixtures/counts14.json` + `posts.json`, zero API token in the browser) and state `[LIVE]` vs `[SPIKE]` vs `[GAP]` boundaries honestly without inventing CLI flags, conversion joins, or compliance claims.
- **Final Verification Gate:**
  - `bun run --cwd site lint:font` (`0` violations, `>= 12px` text)
  - `bun run --cwd site lint:contrast` (WCAG AA OKLCH pass)
  - `bun test --cwd site` (all domain, copy, fixture, and observatory tests pass)
  - `bun run --cwd site build` (all static HTML + `.md` routes build cleanly)
  - `bun tools/file-size.ts` (`0` files in `site/` over `5,000` chars)
  - Visual QA across `/demo` at desktop (`1440px`) and mobile (`375px`) verifying 0 overflow, interactive tabs, cross-filters, noise toggle, and sharp Grid alignment.

---

## Decomposed Tasks (Items 1-8)

### Task 1: Epistemic Truth Segregation & Sharp Grid Chrome
- **Environment:**
  - Read: `site/src/pages/demo.astro`, `site/src/components/demo-board.tsx`, `site/src/components/demo-basalt-console.tsx`, `site/src/components/inside-header.tsx`, `notes/kokumi-jbtd-grid.md`.
  - Write: `site/src/pages/demo.astro`, `site/src/components/demo-board.tsx`, `site/src/components/demo-basalt-console.tsx`.
- **Process:**
  1. Replace rounded starter chrome (`rounded-2xl`, `rounded-xl`, `rounded-lg`, `rounded-md`, pill badges) and Flexbox tab bars (`TabsList`) with sharp `0px` corners and CSS Grid (`grid-cols-*`), keeping `rounded-full` only on 6-8px status dots.
  2. Restrict headline Basalt KPI cards to verified signal (`People` via beacon, completed-day delta vs median, `IP-Verified AI`), and move `Unconfirmed browsers (19,689)` + `Claimed AI (25)` into a bordered secondary Quarantine / Diagnostic strip explaining why unconfirmed traffic is excluded from primary totals.
  3. Ensure any dark Basalt `<a>` buttons include `data-slot="button"`, and keep zero eyebrows in `demo.astro`.
- **Done-when:** `/demo` renders with `0px` corners, CSS Grid tracks, zero unconfirmed-noise inflation in primary KPIs, and passes `lint:font` + `lint:contrast`.

### Task 2: Completed-Day Math & "What Moved" Strip
- **Environment:**
  - Read: `site/src/domain/demo-fixture.ts`, `site/src/domain/demo-observatory.ts`, `dashboard/src/lib/what-moved.ts`, `dashboard/fixtures/counts14.json`.
  - Write: `site/src/domain/demo-observatory.ts`, `site/src/domain/demo-observatory.test.ts`, `site/src/components/demo-what-moved.tsx` (new, `< 5,000` chars).
- **Process:**
  1. Treat trailing day (`2026-11-30`) as in-progress / partial and exclude it from baseline median and completed-day peak calculations (matching `dashboard/src/lib/what-moved.ts`).
  2. Derive typed `MovedSignal[]` cards: Peak Completed Day vs Median (`2026-11-28`, `344` people), Top Non-Root Content Path, Verified AI Share, plus a `2026-11-25` Beacon Dip diagnostic (`22` hits).
  3. Render `DemoWhatMoved` in a sharp symmetric CSS Grid strip between the Basalt console and tabs.
- **Done-when:** Unit tests verify partial-day exclusion, completed-day median math, and `MovedSignal[]` derivation; strip renders cleanly at `1440px` and `375px`.

### Task 3: Real CLI Contract Replacement (`DemoJsonTab`) & `/demo.md` Parity
- **Environment:**
  - Read: `site/src/components/demo-json-tab.tsx`, `site/src/content/codex-cli-read.ts`, `site/src/content/demo.ts`, `site/src/pages/demo.md.ts`.
  - Write: `site/src/domain/demo-cli-json.ts` (new, `< 5,000` chars), `site/src/components/demo-json-tab.tsx`, `site/src/content/demo.ts`, `site/src/domain/demo-observatory.test.ts`.
- **Process:**
  1. Remove the fabricated `kokumi report --window 14d --format json` string completely.
  2. Build a CSS Grid subcommand switcher in `DemoJsonTab` for real shipped commands (`kokumi moved --since 7d --budget 2k`, `kokumi agents --cited --since 14d`, `kokumi privacy --format json`, `kokumi health --site main`), displaying real `--budget` token sizing and `Exit 0` / `Exit 3` / `Exit 5` contract badges.
  3. Wrap all visitor-controlled strings (`path`, `ref`, `referrer_host`) in `{"untrusted": "..."}` quarantine objects matching `cli/`, and sync `demoMarkdown()` in `site/src/content/demo.ts` so `/demo.md` separates verified totals from quarantined noise and includes What Moved, Post Scorecards, and real CLI commands.
- **Done-when:** Zero occurrences of `kokumi report` remain in `site/`; unit tests assert `{"untrusted": "..."}` wrapping and `/demo.md` parity.

### Task 4: Day 1 / Day 7 / Day 30 Post Scorecard Tab
- **Environment:**
  - Read: `dashboard/src/lib/post.ts`, `dashboard/fixtures/posts.json`, `site/src/domain/demo-fixture.ts`, `site/src/components/demo-tabs.tsx`.
  - Write: `site/src/domain/demo-posts.ts` (new, `< 5,000` chars), `site/src/domain/demo-fixture.ts`, `site/src/components/demo-posts-tab.tsx` (new, `< 5,000` chars).
- **Process:**
  1. Adapt the discriminated-union `Checkpoint` model (`counted` vs `outside` + `above` / `at` / `below` vs completed-day median) to compute `day1`, `day7`, and `day30` checkpoints for all 5 entries in `posts.json` from `counts14.json` `beacon_by_day`.
  2. Render `DemoPostsTab` as a sharp tabular Grid / desktop table with stacked mobile cards (`< md`), showing title, path, label (`post`/`product`/`offer`), publish date, and Day 1/7/30 status (distinguishing immature/outside windows from `0`).
- **Done-when:** Unit tests verify all 5 fixture posts produce exact `counted`/`outside` checkpoints (including Day 30 on `/research/content-distribution/tofu-mofu-bofu` and Day 1/7 on `/research/beacon-health`); zero mobile table clipping at `375px`.

### Task 5: Interactive Day / Source / Page Cross-Filtering on Overview
- **Environment:**
  - Read: `site/src/domain/demo-observatory.ts`, `site/src/components/demo-overview-tab.tsx`, `site/src/domain/demo-fixture.ts`.
  - Write: `site/src/domain/demo-observatory.ts`, `site/src/components/demo-overview-tab.tsx`, `site/src/domain/demo-observatory.test.ts`.
- **Process:**
  1. Extend `DemoBoardState` and `DemoBoardEvent` discriminated union with `filter: { kind: "none" } | { kind: "day"; day: string } | { kind: "path"; path: string } | { kind: "source"; source: string }` where clicking an active filter toggles back to `"none"`.
  2. Include compact daily `(day, path, source, n)` slice tuples in `DemoSnapshot` so clicking a daily bar, page row, or source row filters sibling views in place alongside a sharp `Reset filter` control and `?win=&tab=` query persistence.
- **Done-when:** State machine tests cover `selectDay`, `selectPath`, `selectSource`, toggle-off, and `clearFilter`; cross-filtering updates bars, Top pages, and Sources cleanly in browser QA.

### Task 6: Verified vs Claimed AI Ledger & `.md` Twin Evidence (`Agents` Tab)
- **Environment:**
  - Read: `dashboard/fixtures/counts14.json`, `site/src/domain/demo-fixture.ts`, `site/src/components/demo-tabs.tsx`.
  - Write: `site/src/domain/demo-fixture.ts`, `site/src/components/demo-agents-tab.tsx` (new, `< 5,000` chars).
- **Process:**
  1. Partition `DemoAgentsTab` into two distinct sharp-bordered sections: `IP-Verified (Published Operator CIDR)` (`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Claude-User`) vs `Claimed (User-Agent String Only)` (`ClaudeBot`), with verification-basis notes.
  2. Aggregate edge hits by content kind (`.html` vs `.md` / `/llms.txt` from `edge[].kind`) per band/operator so publishers see actual Markdown-twin AI reads.
- **Done-when:** Verified and Claimed bots stay structurally separated; `.md` / `/llms.txt` breakdown sums match `counts14.json` fixture counts in unit tests.

### Task 7: Privacy & Beacon Health Verification Tab
- **Environment:**
  - Read: `src/privacy.rs`, `site/src/content/privacy-rows.ts`, `site/src/components/privacy-table.tsx`, `site/src/components/demo-board.tsx`.
  - Write: `site/src/components/demo-privacy-health-tab.tsx` (new, `< 5,000` chars), `site/src/components/demo-board.tsx`.
- **Process:**
  1. Add `"privacy"` to `DemoTab` (`"overview" | "agents" | "posts" | "privacy" | "json"`) and parse `?tab=privacy` in `parseDemoQuery`.
  2. Render the live `kokumi privacy --table` invariant ledger (`RAW_IP_OPT_IN=false`, 0 cookies, 24-hex daily UTC salted `SHA-256` key, unlinked `geo_hits`, explicit `[LIVE]` vs `[GAP]` notes) alongside a `kokumi health` diagnostic panel detailing the `2026-11-25` beacon dip (`22` hits) and `Exit 3` / `Exit 5` alarm contracts.
- **Done-when:** `Privacy & Health` tab is reachable via click and `?tab=privacy`, passes `lint:contrast` + `lint:font`, and keeps all claims strictly aligned with `src/privacy.rs`.

### Task 8: Interactive "Naive Server Logs vs Kokumi Truth" Noise Toggle
- **Environment:**
  - Read: `site/src/domain/demo-observatory.ts`, `site/src/components/demo-basalt-console.tsx`, `site/src/components/demo-overview-tab.tsx`.
  - Write: `site/src/domain/demo-observatory.ts`, `site/src/components/demo-basalt-console.tsx`, `site/src/components/demo-overview-tab.tsx`.
- **Process:**
  1. Add `noiseMode: "quarantined" | "naive"` and `{ type: "setNoiseMode"; mode: "quarantined" | "naive" }` to `DemoBoardState` / `DemoBoardEvent`.
  2. Add a sharp CSS Grid switch in `DemoBasaltConsole` (`Kokumi Truth` vs `Naive Server Logs`) that visually overlays the real `19,689` `unconfirmed-browser` + `25` `claimed-agent` counts against `People` (`~10x` inflation callout), without changing verified labels or mutating fixture truth when toggled back.
- **Done-when:** Reducer tests cover `setNoiseMode`; toggling in browser QA updates Basalt readout + Overview scale indicator cleanly with zero layout jump.
