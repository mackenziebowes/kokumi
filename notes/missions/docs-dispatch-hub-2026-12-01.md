# Mission: Docs Dispatch Hub (`/docs`) (`2026-12-01`)

> Grounded in [kokumi-jbtd-grid.md](file:///home/mpb/dev/projects/kokumi/notes/kokumi-jbtd-grid.md), [docs-dispatch-hub-2026-12-01-sharpened.md](file:///home/mpb/dev/projects/kokumi/notes/missions/docs-dispatch-hub-2026-12-01-sharpened.md), [docs-dispatch-hub-2026-12-01-value.md](file:///home/mpb/dev/projects/kokumi/notes/missions/docs-dispatch-hub-2026-12-01-value.md), and [docs-dispatch-hub-2026-12-01-ladder.md](file:///home/mpb/dev/projects/kokumi/notes/missions/docs-dispatch-hub-2026-12-01-ladder.md). *(Task 9 culled by user.)*

## Mission Guardrails & Final Verification Gate
- **Architecture & Style:** `bun` only (never `npm`/`yarn`/`pnpm`); CSS Grid over Flexbox; sharp `0px` corners (zero `rounded-xl`/`rounded-lg`/`rounded-md`); `Sora` display headings + `Geist` body + tabular mono telemetry; explicit domain state machines + discriminated unions; hexagonal split (`domain/`, `ports/`, `adapters/`); `< 5,000` chars per source and test file (`bun tools/file-size.ts`); zero eyebrows; zero em dashes; no Playwright (Chromium/browser subagent only).
- **Reality Discipline:** State the honest two-tier boundary (*Cloudflare-Proxied Worker* = full edge AI verification + `.md` counting + beacons vs *External CMS `visit.js` CORS* = human engagement & goals only) without fabricating `[GAP]` features as live.
- **Final Verification Gate:**
  - `bun run --cwd site lint:font` (`0` violations, `>= 12px` text)
  - `bun run --cwd site lint:contrast` (WCAG AA OKLCH pass)
  - `bun test --cwd site` (all domain, copy, route, real-route, and docs-hub tests pass)
  - `bun run --cwd site build` (all static HTML + `.md` routes build cleanly)
  - `bun tools/file-size.ts` (`0` files in `site/` over `5,000` chars)
  - Visual QA across `/docs` at desktop (`1440px`) and mobile (`375px`) verifying 0 overflow, clean Grid tracks, contrast, and live island interactions.

---

## Decomposed Tasks (Items 1-8)

### Task 1: Dedicated `/docs` Route & Crisp Hub Header (Eliminate Stub)
- **Environment:**
  - Read: `site/src/pages/[...path].astro`, `site/src/components/page-main.astro`, `site/src/components/inside-header.tsx`, `site/src/content/route-specs.ts`, `site/src/content/real-routes.ts`.
  - Write: `site/src/pages/docs/index.astro`, `site/src/content/docs-hub.ts`, `site/src/components/docs-hub-page.tsx`.
- **Process:**
  1. Create `site/src/pages/docs/index.astro` wrapping `<Base>` (`max-w-5xl` container) so `realRoutes("html")` excludes `/docs` from `[...path].astro` and stops rendering the false `stub` card (`page-main.astro`).
  2. Render `InsideHeader` with `$0` self-hosted framing (`Cloudflare Worker + D1 analytics, scoped CLI, and machine-readable twins`) and primary CTA (`/docs/quickstart`, label `"Start quickstart"`).
  3. Omit `RouteLists` below `CtaBand` so `CtaBand` stays the sole closing action block.
- **Done-when:** `GET /docs` renders the dedicated hub with zero "launch list / stub" copy, zero eyebrows, sharp `0px` borders, and passes `real-routes.test.ts` + `links.test.ts`.

### Task 2: Ordered Quest & Audit Grid
- **Environment:**
  - Read: `site/src/content/docs-quest-data.ts`, `site/src/content/docs-loadouts.ts`, `site/src/content/links.ts`, `site/src/content/site.ts`.
  - Write: `site/src/components/docs-hub-tracks.tsx`, `site/src/content/docs-hub.ts`.
- **Process:**
  1. Separate the linear **Onboarding Track (`01`..`04`)** (`Quickstart`, `Self-hosting`, `API reference`, `CLI and agent skills`) from **Audit & Source (`Data and privacy` + `Repository README`)**.
  2. Render the 4 Quest nodes in a symmetric 2x2 CSS Grid (`md:grid-cols-2`) of sharp Washi cards showing step index (`01`..`04`), `Sora` title link, plain-language summary, done-gate command/signal, and direct `.md` link.
  3. Render `Data and privacy` (`RAW_IP_OPT_IN=false`, 24-hex daily UTC `SHA-256` keys, unlinked `geo_hits`) and the GitHub Repository README in a 2-column CSS Grid below.
- **Done-when:** All 5 core docs routes + README appear in ordered Grid cards without layout shifts, each `< 5,000` chars per component module.

### Task 3: Machine Dispatch Footer Strip (`/llms.txt` & `.md` Index)
- **Environment:**
  - Read: `site/src/pages/llms.txt.ts`, `site/src/domain/doc-loadout.ts`, `site/src/content/docs-loadouts.ts`.
  - Write: `site/src/components/docs-hub-tracks.tsx` (or `docs-hub-page.tsx`).
- **Process:**
  1. Add a crisp bottom machine-index bar above `CtaBand` listing `/llms.txt`, `/docs.md`, and canonical `.md` links for all 5 core docs (`/docs/quickstart.md`, `/docs/self-hosting.md`, `/docs/api.md`, `/docs/cli.md`, `/docs/data-and-privacy.md`) with precomputed approximate token sizes (`formatTokens`).
- **Done-when:** Clicking any `.md` or `/llms.txt` link resolves to HTTP 200 in built `site/dist/` with valid WCAG AA contrast.

### Task 4: Persona / Situation Triage Router
- **Environment:**
  - Read: `notes/kokumi-jbtd-grid.md`, `notes/decisions.md`.
  - Write: `site/src/content/docs-hub.ts`, `site/src/components/docs-hub-page.tsx`.
- **Process:**
  1. Build a 4-card CSS Grid (`md:grid-cols-2 lg:grid-cols-4`) routing visitors by exact starting constraint within `< 5` seconds:
     - **External CMS (`visit.js` CORS)** -> `/docs/quickstart` (scoping honestly: human engagement & goals only; no edge AI bots without CF proxy).
     - **Cloudflare Worker + D1** -> `/docs/self-hosting` (full IP-verified AI crawlers, `.md` counts, and beacons).
     - **Privacy / Legal Audit** -> `/docs/data-and-privacy` (`RAW_IP_OPT_IN=false`, schema & zero-cookie proof).
     - **Terminal / Agent Setup** -> `/docs/cli` (15 CLI commands, `{"untrusted": "..."}`, `403` `handover`).
- **Done-when:** All 4 triage routes link cleanly to real paths, explicitly declare the Cloudflare-proxy vs external-CMS distinction, and stack evenly on mobile (`375px`) and desktop (`1440px`).

### Task 5: Live `kokumi.quest.v1` Resume Strip (`client:load`)
- **Environment:**
  - Read: `site/src/domain/docs-quest.ts`, `site/src/adapters/local-quest-storage.ts`, `site/src/content/docs-quest-data.ts`.
  - Write: `site/src/components/docs-hub-resume.tsx` (`client:load`).
- **Process:**
  1. Subscribe to `local-quest-storage.ts` (`QUEST_CHANGE_EVENT` and `storage` events) inside a small sharp Washi status bar (`docs-hub-resume.tsx`).
  2. Compute `questProgress(state)` (`confirmed/4`), `questPhase(state)`, and the first non-confirmed objective in `quickstartObjectives` to render a **"Resume: <objective label>"** deep link (`${obj.docPath}${obj.sectionAnchor}`).
  3. Wire a fixed-width CSS Grid **`Copy remaining for agent`** button calling `buildAgentHandoff(state, origin)` (hidden or showing completion status when `phase === "complete"`).
- **Done-when:** Toggling Quickstart objectives persists across `/docs/quickstart` and `/docs`, updating confirmed count and resume link live with zero layout jump.

### Task 6: Codex Fault & Reference Quick-Jumps
- **Environment:**
  - Read: `site/src/content/codex-cli-commands.ts`, `site/src/content/codex-cli-exits.ts`, `site/src/content/codex-api-read.ts`, `site/src/content/codex-api-write.ts`.
  - Write: `site/src/content/docs-hub.ts`, `site/src/components/docs-hub-tracks.tsx`.
- **Process:**
  1. Render a compact sharp Grid of direct hash jumps into existing Reference Codex proof bays:
     - `/docs/cli#cmd-health` (`Beacon & canary snapshot`)
     - `/docs/cli#exit-3` (`health_alert: silent beacon`)
     - `/docs/cli#exit-4` (`auth: token / 403 scope`)
     - `/docs/api#api-counts` (`GET /api/v1/counts rollups`)
     - `/docs/api#status-409` (`Idempotency-Key conflict`)
- **Done-when:** Every hash target matches an actual `CodexEntry.id` (`findCodexEntry`) and auto-expands that entry when clicked from `/docs` (verified via test and browser).

### Task 7: Full `.md` Twin Dispatch Parity (`docs.md.ts`)
- **Environment:**
  - Read: `site/src/pages/[...path].md.ts`, `site/src/content/docs-pages.test.ts`, `site/src/content/machine.ts`.
  - Write: `site/src/pages/docs.md.ts`, `site/src/content/docs-hub.ts` (`docsHubMarkdown()`), `site/src/content/docs-pages.test.ts` (add assertions).
- **Process:**
  1. Export `docsHubMarkdown()` from `site/src/content/docs-hub.ts` serializing: triage matrix (including the external-CMS vs CF-proxy boundary), onboarding track (`01`..`04`), privacy ledger entry, Codex hash anchors, `.md` URLs, `/llms.txt`, and `kokumi describe --format onboarding-skill`.
  2. Create `site/src/pages/docs.md.ts` serving `docsHubMarkdown()` as `text/markdown; charset=utf-8` so `realRoutes("markdown")` skips `[...path].md.ts`.
- **Done-when:** `GET /docs.md` renders valid zero-em-dash Markdown matching HTML content parity, tested by unit assertions in `docs-pages.test.ts`.

### Task 8: Interactive Pre-Flight Delegation Dispatcher (`client:load`)
- **Environment:**
  - Read: `site/src/domain/doc-loadout.ts`, `site/src/components/doc-loadout-strip.tsx`, `site/src/components/doc-loadout-chips.tsx`.
  - Write: `site/src/domain/docs-dispatch.ts`, `site/src/domain/docs-dispatch.test.ts`, `site/src/components/docs-dispatcher.tsx` (`client:load`).
- **Process:**
  1. Create a pure hexagonal state machine in `docs-dispatch.ts`: constraint preset union (`"cf-worker" | "external-cms" | "rust-cli" | "privacy-audit"`), optional already-have toggles (`"wrangler-auth" | "d1-ready" | "tokens-set"`), and `DispatchCopyState` (`"idle" | "copied" | "failed"`), plus deterministic `compileDispatchEnvelope(...)` and `estimateTokens(...)`.
  2. Keep copy compilation client-side/synchronous from exact constraint tracks so agents receive: filtered `.md` twin list, `kokumi describe --format onboarding-skill`, `--dry-run` rule, `Exit 5` quota guard, `{"untrusted": "..."}` safety warning, and `403` `handover` exit gate.
  3. Build `docs-dispatcher.tsx` using CSS Grid (`0px` borders): preset selector grid + prerequisite grid + full-width Basalt copy bar displaying exact live token count (`Copy Dispatch Envelope · N tok`).
- **Done-when:** `docs-dispatch.test.ts` covers all state transitions, filtered `.md` inclusion/exclusion, zero em dashes, zero `meridian`, and file size `< 5,000` chars.
