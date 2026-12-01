# The Ladder Results: Self-Hosted Operator Dashboard (`2026-12-01`)

### Problem Statement
Kokumi's Edge Worker and Rust CLI are `[LIVE]`, but `dashboard/` remains an undeployed `[SPIKE]` that omits live `/api/v1/posts`, `/api/v1/health`, and `/api/v1/privacy` fetching, hardcodes one author's domain and timezone, and ships default rounded shadcn sidebar chrome outside Kokumi's CSS Grid and lint contracts.

### Viewpoint / Role
Principal Self-Hosted Telemetry & Operator-UX Architect

---

### Tier 1: Drunk & On Drugs
Keep the hardcoded `mackenziebowes.com` fallback and `America/Vancouver` timezone, leave live `PostTable` unhydrated, mix verified and claimed bots in one chart, keep the `SidebarProvider` rounded gradient card starter layout, and bolt on decorative globe/realtime widgets and unbuilt multi-site UI placeholders.

---

### Tier 2: Standard Professional (Promote `[SPIKE]` to Deployable `[LIVE]`)
*Hidden belief of Tier 1:* Believed fetching `/api/v1/counts` over a starter template makes a production self-hosted dashboard, overlooking missing live post scorecards, hardcoded author config, Node-only test scripts, and visual system drift.

1. **Full Live Worker Hydration (`counts` + `posts` + `health` + `privacy`):** Extend `dashboard/server/source.ts` and `dashboard/worker/index.ts` to fetch `/api/v1/counts`, `/api/v1/posts` (mapping `published_at` -> `publishedAt`), `/api/v1/health`, and `/api/v1/privacy` server-side in parallel with clean fallback/partial-error states and strict `KOKUMI_READ_TOKEN` server-only isolation.
2. **Configurable Self-Host Deploy & Bun Tooling Cleanup:** Remove hardcoded `mackenziebowes.com` / `America/Vancouver` assumptions in favor of `KOKUMI_ORIGIN`, `KOKUMI_SITE`, and optional `KOKUMI_TIMEZONE` (default UTC / local Intl), convert `dashboard/package.json` tests to `bun test`, add a `deploy` script (`bunx wrangler deploy`), update `dashboard/wrangler.jsonc` comments/vars cleanly, and ensure `< 5,000` chars per `dashboard/src/` + `dashboard/server/` file.
3. **Kokumi Sharp `0px` Layered CSS Grid Chrome:** Replace generic shadcn sidebar/rounded-xl gradient cards (`dashboard/src/index.css`, `dashboard.tsx`, `section-cards.tsx`, `what-moved-strip.tsx`) with layered `@layer base`/`@layer components` CSS (`tokens.css` parity), sharp `0px` corners, CSS Grid tracks (avoiding Flexbox wrap jumps), `>= 12px` floor (`lint:font`), and `lint:css` / `lint:contrast` coverage for `dashboard/`.

---

### Tier 3: Top Tier Professional (Multi-Persona Operator Console)
*Hidden belief of Standard Professional:* Believed wiring 4 endpoints into a clean theme finishes the operator UX, overlooking Law #3 exception wakeups, Marcus's verified-vs-claimed/`.md` segregation, Nadia's live audit tab, and interactive mobile-safe inspection.

4. **Exception-First Health & Quota Fuse Banner:** Consume live `/api/v1/health` (`canary` + Cloudflare `limits`) alongside recent completed-day beacon drop detection (`n` collapse vs rolling median) to surface an unmistakable sharp Basalt/Vermilion alert bar only when unhealthy or approaching quota (`Exit 3`/`Exit 5` thresholds), staying calm when healthy.
5. **Segregated Verified vs Claimed AI & `.md` Twin Panel (`AgentPanel`):** Partition `AgentPanel` strictly into `IP-Verified (Published Operator CIDR)` vs `Claimed (UA String Only)` sections (no mixed chart), quarantine `Unconfirmed-Browser` + `Unrecognised` noise in a collapsible/secondary edge diagnostic block, and display per-operator/page `.html` vs `.md`/`/llms.txt` twin counts from `edge[]`.
6. **Live Privacy Audit View (`/api/v1/privacy`) & Honest `[GAP]` Disclosure:** Add a dedicated `Privacy` detail tab rendering live `/api/v1/privacy` `config` + `rows` directly from the deployed Worker (`RAW_IP_OPT_IN`, cookie omission, daily UTC key rotation, unlinked `geo_hits`), transparently noting shipped vs unbuilt Worker capabilities without faking unbuilt endpoints.
7. **Interactive Cross-Filtering & Mobile-Safe Post Scorecards:** Add click-to-filter slice state (day / path / source) via an explicit domain state machine across Overview, Chart, and Detail tables, and add responsive `< md` card rows for `PostTable` (Day 1 / Day 7 / Day 30 vs median) so mobile (`375px`) has zero horizontal clipping.

---

### Tier 4: Move 37 (Portable Proof Artifacts & CLI Parity)
*Hidden belief of Top Tier Professional:* Believed the dashboard's job ends at in-browser inspection, missing Law #5 (Fiduciary Alibi Mint) and Devon's smooth handoff between `< 30s` human triage and terminal coding agents.

8. **One-Click Alibi & Proof Exporters (Copy Markdown / JSON):** Add deterministic copy-to-clipboard proof exporters inside `WhatMovedStrip`, `AgentPanel` (Sponsor AI Ledger), and the `Privacy` tab (Legal Stored-vs-Omitted Receipt) with explicit `copied`/`failed` feedback states matching Kokumi's contract.
9. **Contextual CLI Parity Strip (`kokumi` Mirror):** Display a compact sharp Basalt bar syncing with the active window/tab/selected post to show the exact equivalent `kokumi` CLI command (`kokumi moved --since 7d`, `kokumi post <slug>`, `kokumi agents --cited`, `kokumi health`, `kokumi privacy --table`) with copy affordance so operators transition seamlessly between GUI checks and automated agent workflows.

---

### Evidence Worship Audit
Nothing in Tiers 2-4 requires external research or waiting on unbuilt backend APIs:
- `/api/v1/counts`, `/api/v1/posts`, `/api/v1/health`, and `/api/v1/privacy` are already shipped and inspected in `src/read/`.
- Offline fixture data (`counts14.json`, `posts.json`) is already in `dashboard/fixtures/`.
- Layered CSS contracts and lint patterns (`css-architecture.ts`, `lint-css.ts`, `lint-font-floor.ts`, `contrast.ts`) already exist in the repository.
