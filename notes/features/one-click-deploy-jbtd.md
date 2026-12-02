# Fractal JTBD-Grid: One-Click "Deploy to Cloudflare" Button

## The Feature as a Vehicle (Reality Boundary)

**One-Click "Deploy to Cloudflare" Button** gives browser-first users a real `Deploy to Cloudflare` flow (`deploy.workers.cloudflare.com` + copy-paste `<script>` tag) that provisions the Worker, D1 schema, cryptographic `VISITOR_SALT`, and initial read token in ~2 minutes — delivering the same `$0` sovereignty outcome as `kokumi describe --format onboarding-skill` without requiring local Rust toolchains or manual Wrangler edits.

**Codebase reality boundary today:**
- **Shipped:** `wrangler.example.jsonc` (`worker-build --release`, `ASSETS`, `DB` placeholder `REPLACE_WITH_D1_DATABASE_ID`, `ALLOWED_ORIGINS`), `schema.sql`, `migrations/`, `assets/visit.js`, `/deploy` stub page copy (`site/src/content/pages/deploy.ts`), and the CLI onboarding skill (`kokumi init` / `deploy` / `snippet` / `verify` / `handover`) for terminal agents.
- **Missing:** No deployable `wrangler.jsonc` template compatible with Cloudflare's automated Workers Builds clone flow, no `worker-build` toolchain bootstrap or prebuilt build script guarantees for browser-only CF deploy containers, no idempotent schema auto-migration or safe `VISITOR_SALT` / `READ_TOKEN` generation inside the 1-click flow, and no zero-CLI guided snippet/verify completion screen (`features-plug.ts` marks `deploy` as `planned`).

---

## Behavioural Microeconomics (Glycogen, Cognition & Desire)

Swapping **money -> glycogen** and **consumption -> cognition & action**:
1. **Effort & Time Fear (The Hidden Objection Behind "Where's Hosted?"):** Nobody actually wants another `$19/mo` SaaS account; "hosted" is mental shorthand for *"2 minutes, no yak-shaving."* Seeing `cargo install worker-build`, `wrangler d1 create`, copy-pasting UUIDs into JSONC, and running raw SQL migrations triggers instant abandonment before page #1 is ever tracked.
2. **Rust Toolchain Dread for Non-Rust Builders:** Almost every Next.js, Astro, WordPress, or agency builder clicking `/deploy` does *not* have Rust + `wasm32-unknown-unknown` installed locally — forcing local compilation breaks adoption even if they already have Node/Bun.
3. **Half-Deployed Orphaning Risk:** Even when a template clicks "Deploy", landing on a silent `500 D1_ERROR: no such table: hits` or blank root `/` with no snippet instructions makes users blame the product and quit in 90 seconds.
4. **The Deep Secret of Desire (Adaptation):** Clicking one button and seeing the `<script>` tag verify a live hit grants instant relief; within minutes adaptation hits and the user immediately wants to point their coding agent (`kokumi init` / `dashboard`) at that freshly deployed Worker URL cleanly.

---

## 1a. User & Consumer JTBD-Grids (Humans & Models)

### Consumer 1: The Non-Rust Indie Builder ("Elena / Browser-First Maker")
Visits `/deploy` or `/pricing` ready to try Kokumi, wants zero Rust installs and zero manual SQL commands.
- **Peers / Rivals:** Makers deploying Umami to Railway/Vercel in 2 clicks or signing up for Plausible's 30-day trial in 90 seconds.
- **Status Artifact:** A green Cloudflare deploy completion page + live `https://kokumi-analytics.<user>.workers.dev/` verification card confirming `"1 test view recorded — paste this 1-line script."`
- **Desire Gap & Adaptation:** Expects 1-click deploy to match hosted SaaS speed; once live, adapts immediately into wanting dashboard visuals and Slack alerts without leaving the `$0` free plan.

1. **Current emotional state:** Intimidated by setup tax and skeptical of "self-host in minutes" claims — sees `Rust Worker + D1 + schema.sql` and fears burning a Saturday debugging `worker-build`.
2. **Attributed material conditions:** `wrangler.example.jsonc` requires editing `REPLACE_WITH_D1_DATABASE_ID`, running manual D1 SQL creation/execution, installing `worker-build`, and setting `VISITOR_SALT` + `READ_TOKEN` secrets by hand (`features-plug.ts: Today: wrangler deploy plus schema steps in the README`).
3. **Target emotional state:** Delighted momentum — clicks **Deploy to Cloudflare**, enters domain origin, gets D1 + Worker + schema provisioned automatically, pastes `<script>` tag, and sees green verification in 2 minutes.
4. **Attributed goal conditions:** Working `deploy.workers.cloudflare.com` template with automated D1 provisioning + idempotent schema init, auto-generated `VISITOR_SALT`, clear post-deploy snippet/verify flow, and `$0` bill.

### Consumer 2: The Small-Business Web Builder ("Priya / webdesignvernon")
Deploys isolated Kokumi collectors across multiple local business Cloudflare accounts (`1 CF Account / 1 Worker / 1 D1 per client`).
- **Decision Makers / Clients:** Client bookkeepers/owners who approve a quick Cloudflare button under their own account far faster than setting up CLI terminal tools.
- **Status Artifact:** A clean client onboarding SOP: log into client's Cloudflare -> click Deploy -> paste `<script>` into Shopify/WordPress/Astro -> copy read token into agency fleet board.
- **Desire Gap & Adaptation:** Wants repeatable 3-minute per-client provisioning; quickly adapts into wanting seamless handover of just the read token (`handover`) back to her agency CLI/dashboard.

1. **Current emotional state:** Friction-bound on client onboarding — repeating manual Wrangler CLI + `schema.sql` steps on every fresh client Cloudflare account slows small builds down.
2. **Attributed material conditions:** Manual README deploy steps scale linearly per client account and expose raw setup clutter to non-technical clients during screen shares.
3. **Target emotional state:** Repeatable 3-minute SOP — spins up each client's isolated `$0` collector cleanly in the browser and links its read token into the agency cockpit.
4. **Attributed goal conditions:** Repeatable one-click template supporting custom `ALLOWED_ORIGINS` prompt, idempotent D1 migration, safe token generation, and instant `<script data-endpoint=...>` output.

### Consumer 3 (Model / Agent): The Autonomous Setup & Verification Agent ("Claude / Codex Operator")
Sometimes invoked *after* a human already clicked `Deploy to Cloudflare` (`"I deployed it via the button, now wire my site and verify it"`), or asked to run headless setup directly.
- **Peers / Principal:** Human user (who hates an agent overwriting an already-deployed Worker or printing secrets into git/chat).
- **Status Artifact:** A clean bridge command (`kokumi link-deployed` / `kokumi verify`) that adopts a 1-click-deployed Worker seamlessly without forcing re-deploying from source.
- **Desire Gap & Adaptation:** Prefers idempotent adoption and loud `status` introspection (`/api/v1/health` reporting schema state) over assuming blank infrastructure.

1. **Current emotional / preference state:** State-aware and non-destructive — needs to detect whether a human already clicked the button vs. starting from scratch, and never wipe live D1 data or re-create duplicate Workers.
2. **Attributed material conditions:** CLI `init` / `deploy` flow assumes CLI-driven `wrangler` deployment from start to finish; there is no post-button Worker health check confirming auto-migration and salt readiness.
3. **Target emotional / preference state:** Seamless human-agent handoff — user clicks the browser button if desired, pastes site script + token, and the agent runs `kokumi verify` + `kokumi health` immediately with zero friction.
4. **Attributed goal conditions:** Idempotent schema state surfaced on `/api/v1/health`, explicit pre-check if `VISITOR_SALT` is unset, and spotless handoff between browser 1-click deploy and CLI `snippet` / `verify`.

---

## 1b. Owner JTBD-Grid (Mackenzie / MBSI)

Mackenzie's top stated goal (`Product-Marketing 1.1.0`) is **100 websites running Kokumi in 30 days** (`deploy_click` / `onboarding-skill` top-of-funnel), while defeating the #1 buyer objection (*"Why isn't there a hosted plan?"*).
- **Decision Makers / Rivals:** Competing directly against Plausible/Umami sign-up time without taking on hosted SaaS support/SLA liability yet.
- **Status Artifact:** An unmistakable `"Deploy to Cloudflare"` button on `/deploy` and `README.md` that works cleanly end-to-end in a screen recording/animation (`objection-handling-video-requests.md` Effort & Time handle!).
- **Desire Gap & Adaptation:** Removing local CLI/Rust prerequisites opens the top of the funnel beyond hardcore terminal users (WordPress, Webflow, Shopify, Sphere's sites) immediately.

1. **Current emotional state:** Constrained by setup friction — terminal-agent onboarding works well for Claude Code/Codex power users, while non-agent visitors hitting `/deploy` still hit manual README Wrangler walls.
2. **Attributed material conditions:** `deploy` sits `planned` in `features-plug.ts`, lowering `deploy_click` -> live-install conversion for browser visitors.
3. **Target emotional state:** Frictionless `$0` adoption — both routes (terminal coding agent *and* browser 1-click button) converge on the exact same 2-minute live collector outcome, cleanly demoable on video.
4. **Attributed goal conditions:** Bulletproof `Deploy to Cloudflare` flow building without local Rust toolchain errors, provisioning D1 + schema + salt automatically, and raising the 30-day live-site conversion curve.

---

## 1c. Builder & Maintainer JTBD-Grid (Coding Agent)

The agent preparing `wrangler.jsonc` deploy template config, build script resilience, idempotent schema/auth bootstrap, and `/deploy` documentation.
- **Principal / Constraints:** `AGENTS.md` (`< 5,000` chars/file, hexagonal modules, explicit state machines, Bun only), Cloudflare Workers Builds environment limits, strict zero-insecure-defaults security.
- **Status Artifact:** Deterministic `BootstrapState` tests (`Unmigrated -> SchemaReady -> Secured`) proving zero silent auth bypasses and safe idempotent `CREATE TABLE IF NOT EXISTS` migrations.
- **Desire Gap & Adaptation:** Cloudflare Deploy buttons clone the repo root, bind D1 automatically, and run `build.command` — if Workers Builds lacks `worker-build` or `schema.sql` isn't auto-applied via `migrations_dir` / boot check, every 1-click deploy silently fails!

1. **Current emotional / operational state:** Deeply skeptical of fragile CI containers and insecure quick-start defaults — one missing `cargo install` binary or an un-salted/un-tokened Worker is an instant broken deploy or security bug.
2. **Attributed material conditions:** `wrangler.example.jsonc` uses `build.command = "worker-build --release"` without toolchain check/bootstrap, lacks D1 `migrations_dir` / auto-migrate guarantee, and expects manual `wrangler secret put`.
3. **Target emotional / operational state:** Hermetic, loud-failing 1-click bootstrap — deterministic build script handles `worker-build` cleanly, idempotent schema migration runs safely on first provision/deploy, and missing secrets fail closed (`503 SetupRequired`) rather than weak defaults.
4. **Attributed goal conditions:** Verified Workers Builds command, clean template `wrangler.jsonc` + `d1_migrations` wiring, fail-closed `BootstrapState` auth/salt check, and live `/deploy` wizard sync.
