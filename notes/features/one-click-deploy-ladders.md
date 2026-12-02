# The Ladder Results: One-Click "Deploy to Cloudflare" Button

---

## Pass 1 — Key Vehicle Traits (Be, Do, Have)

### Problem Statement
Define the key vehicle traits that **One-Click "Deploy to Cloudflare" Button** must signal (Be, Do, Have) for each player: the User/Consumer (humans and AI agents), the Owner (Mackenzie / MBSI), and the Builder/Maintainer (coding agents).

### Viewpoint/Role
Consumer Psychologist

### Drunk & On Drugs
Stick a `Deploy to Cloudflare` badge in `README.md` pointing at a broken repo with `REPLACE_WITH_D1_DATABASE_ID` hardcoded, let users wait 4 minutes for Rust builds to fail with `"worker-build: command not found"`, deploy an un-migrated Worker that crashes `500` on `/api/hit`, silently fall back to `VISITOR_SALT = "default-dev-salt"` + `READ_TOKEN = "admin"` when secrets aren't set, and leave them staring at `"workers.dev"` JSON 404 with zero hint what `<script>` tag to paste!

### A standard professional
Prepare a deployable `wrangler.jsonc` template (`migrations_dir = "migrations"` + automated D1 binding + `build.command` installing/running `worker-build`), generate secrets or prompt for `ALLOWED_ORIGINS` / `READ_TOKEN` / `VISITOR_SALT` inside Cloudflare's Deploy UI, update `/deploy` page copy with exact steps + `<script>` snippet generator, and mark `deploy` live once tested end-to-end on a fresh Cloudflare account.
- **User (Be / Do / Have):** *Be* unblocked without local terminal setup; *Do* deploy Kokumi in ~2–3 minutes from a browser; *Have* a live Worker URL and ready-to-paste `<script>` snippet.
- **Owner (Be / Do / Have):** *Be* competitive on onboarding speed; *Do* defuse the "why no hosted plan?" objection; *Have* a higher `deploy_click -> live install` rate.
- **Builder (Be / Do / Have):** *Be* reliable across clean CF environments; *Do* automate build + D1 schema + secret setup cleanly; *Have* clean fail-closed checks.

*Why couldn't the version below perceive this?* The drunk version shipped a deceptive broken button and catastrophic insecure default secrets.

### A top tier professional
Recognize the **Two Moment-of-Truth Cliffs** in browser 1-click deploys: (1) **Wait Anxiety** (Rust compiles take 2–4 minutes inside fresh build containers; silence feels broken unless explained upfront), and (2) **Post-Deploy Void** (Cloudflare finishes deploying and leaves the user on `https://kokumi-analytics.<subdomain>.workers.dev` — if hitting `/` returns `404`, the user doesn't know what to do next!). Design around **Zero-Mystery Completion + Dual-Path Convergence**:
- **For Human Users (Elena / Priya):**
  - **Be:** A *confident self-hoster* who achieves hosted-SaaS speed without surrendering data or paying monthly rent.
  - **Do:** Click **Deploy to Cloudflare**, enter only their website domain (`ALLOWED_ORIGINS`), wait knowing what Cloudflare is provisioning (`Worker + D1 + schema`), open their new Worker URL directly, and immediately see an interactive **"Paste This `<script>` + Verify Now"** landing card (`No dead 404!`).
  - **Have:** Real `<script src=".../visit.js">` snippet auto-populated for their origin, a working live `Test Ping` button verifying first D1 write right in the browser, and clear next-step handover (`kokumi` CLI or local `dashboard/`).
- **For Model / Agent Consumers:**
  - **Be:** A *compatible setup finisher*.
  - **Do:** Adopt any 1-click-deployed Worker cleanly (`kokumi attach` / `kokumi verify`) without wiping D1 or re-deploying over the user's button setup.
  - **Have:** Idempotent schema status in `/api/v1/health` and clear detection of `BootstrapState` (`SaltConfigured`, `SchemaVersion`, `BeaconVerified`).
- **For Owner (Mackenzie / MBSI):**
  - **Be:** The *proof that `$0` self-hosting doesn't mean 45-minute setup*.
  - **Do:** Record a clean 60-second visual walkthrough (`objection-handling-video-requests.md`) directly addressing Effort & Time Fear, lifting installs toward the 100-site target.
  - **Have:** Feature parity between browser humans and terminal agents without maintaining centralized SaaS servers.
- **For Builder / Maintainer:**
  - **Be:** A *hermetic release engineer*.
  - **Do:** Guarantee reproducible builds in Cloudflare's ephemeral Linux container (no missing Rust targets), idempotent D1 migrations, and fail-closed secret hygiene.
  - **Have:** Explicit `BootstrapState` checks, zero hardcoded default salts, and clean separation between public collector landing status and protected `/api/v1/*` telemetry.

*Why couldn't the version below perceive this?* The standard professional stopped at "the Cloudflare deploy succeeded," forgetting what greets the user when they click `"Visit your Worker"` (often a bare 404 or empty text!) and ignoring the anxiety of Rust container build times and post-deploy verification.

### Move 37
Eliminate **Both** the 3-minute Rust build timeout *and* the "empty token / manual SQL" wall by shipping an **Ephemeral Setup Receipt + Prebuilt-WASM / Single-Command Cloudflare Template**:
- Why wait 3–4 minutes compiling Rust inside Cloudflare's small free build container (risking build timeouts or cargo cache failures)? Ship **tagged release artifacts / deterministic WASM build step (`build/worker` synced or fast cached installer)** OR a dedicated lightweight deploy branch (`deploy-cf` built cleanly by GitHub Actions on every release tag!) so `Deploy to Cloudflare` deploys in **~20 seconds instead of 4 minutes**!
- AND on the freshly deployed Worker's root `GET /` (only when `ASSETS` doesn't override `/` on the bare `workers.dev` collector subdomain!), render a **Zero-Secret Live Setup Card** showing ONLY safe non-sensitive status (`Schema Ready · First Hit: Waiting...` + exact `<script src="https://<current-host>/visit.js" data-endpoint="https://<current-host>" defer></script>` tag + live **"Fire Test Hit"** check), while keeping `/api/v1/*` 100% locked behind `READ_TOKEN` — turning the Worker's own root URL into its self-onboarding proof engine!

*Why couldn't the version below perceive this?* The top-tier professional still forced every single user's browser deploy to compile the full Rust + `worker-build` dependency tree from scratch inside Cloudflare's build container and treated the Worker's bare `workers.dev` URL as an inert backend instead of a safe post-deploy verification landing card.

---

## Pass 2 — Implementation Architecture (Data Types, Interface, Error Handling, Guards)

### Problem Statement
How should I implement **One-Click "Deploy to Cloudflare" Button** (data types, interface, error handling, guards) across `wrangler.jsonc`, `migrations/`, GitHub Actions / build scripts, Rust Worker (`src/`), and `site/` (`/deploy`)?

### Viewpoint/Role
Superintelligent Coding Agent

### Drunk & On Drugs
Check in `VISITOR_SALT = "kokumi-default-salt"` and `READ_TOKEN = "demo"` inside `wrangler.jsonc` `"vars"` so every 1-click user deploys identical known public hashes and open admin/read access to the whole internet! Expose an unauthenticated `/setup?reset=true` route on the Worker that lets anyone overwrite D1 schema or mint a fresh `read` token from the public internet, or mutate `schema.sql` dynamically on every single `POST /api/hit` request (`5x` D1 overhead forever).

### A standard professional
1. Keep `wrangler.example.jsonc` clean for custom local setups and add a Cloudflare Deploy template `wrangler.jsonc` (with `d1_databases` `migrations_dir = "migrations"` bundling full initial `schema.sql` as `0001_init.sql`, `ASSETS`, `ALLOWED_ORIGINS` prompt, and Workers Builds `build.command`).
2. Add a build bootstrap script (`tools/cf-build.sh`) checking/installing `worker-build` + `wasm32-unknown-unknown` cleanly if absent in Cloudflare's build environment.
3. Require `VISITOR_SALT` and initial `READ_TOKEN` via Cloudflare Deploy button secret/var prompts (using CF template secret generation where supported, or clean fail-closed check on `503 SetupRequired`).
4. Build `/deploy` page in `site/` with the real `https://deploy.workers.cloudflare.com/?url=...` button, platform `<script>` switcher, and CLI `onboarding-skill` twin side-by-side.

*Why couldn't the version below perceive this?* The drunk version committed catastrophic hardcoded credentials and exposed unauthenticated mutation routes.

### A top tier professional
Design around **fail-closed `BootstrapState` validation, zero-default secret hygiene, idempotent D1 migrations, and dual human/agent parity** (`< 5,000` chars per file):

1. **Idempotent Migrations (`migrations/0001_initial_schema.sql` + `wrangler.jsonc`):**
   - Fold canonical `schema.sql` + scoped-token/onboarding tables into ordered `migrations/` with `"migrations_dir": "migrations"` under `d1_databases[0]` in template `wrangler.jsonc`, so `wrangler d1 migrations apply --remote` runs automatically during Cloudflare Deploy provisioning (zero manual `wrangler d1 execute` step!).
   - Keep `schema.sql` parity enforced by unit test (extending existing `schema_and_migration_both_define_scoped_token_tables` pattern in `src/auth/policy.rs`).

2. **Explicit Fail-Closed Bootstrap State Machine (`src/bootstrap.rs`):**
   ```rust
   #[derive(Debug, Clone, PartialEq, Eq, Serialize)]
   #[serde(tag = "state", rename_all = "kebab-case")]
   pub enum BootstrapState {
       MissingVisitorSalt,       // returns 503 loudly on /api/hit; never uses a fallback string!
       MissingAuthTokenConfig,   // /api/v1/* refuses all requests cleanly (401/503)
       UnmigratedDatabase,       // actionable message: run D1 migrations
       Ready,
   }
   ```
   - **Invariant:** `src/privacy.rs` *never* accepts an empty or known-placeholder `VISITOR_SALT`. If `BootstrapState != Ready`, `GET /api/v1/health` (if authorized) or Worker logs surface the exact missing binding/secret unambiguously.

3. **Build-Pipeline Guard & Prebuilt Artifact Option (`tools/cf-build.sh` / `.github/workflows/deploy-branch.yml`):**
   - **Option A (Source Build):** `tools/cf-build.sh` verifies `rustup target add wasm32-unknown-unknown` and installs pinned `worker-build` version cleanly before running `worker-build --release` (reproducible, locked version).
   - **Option B (Fast Deploy Branch / Artifact Sync):** Release workflow builds `build/worker/shim.mjs` + `index_bg.wasm` onto a clean orphan `cf-deploy` branch containing *only* `build/`, `assets/`, `migrations/`, and template `wrangler.jsonc` — letting `https://deploy.workers.cloudflare.com/?url=<repo>/tree/cf-deploy` skip Rust compilation completely (~20s deploys, zero toolchain failures!).

4. **Security & UX Guards:**
   - **Zero Secret in URL / Logs / HTML:** Root `/` landing diagnostics card (only served when `ASSETS` has no `index.html`, i.e., bare collector Worker) displays ONLY `{ host, schema_ready, test_hit_count }` and the `<script>` tag — **never prints `VISITOR_SALT`, `READ_TOKEN`, or `D1` IDs**.
   - **CORS Allowlist Guard:** Template requires explicit `ALLOWED_ORIGINS` (or `workers.dev` origin only for the self-test ping); prevents arbitrary third-party domains hijacking the user's free-tier quota (`Exit 5` protection intact).
   - **Human <-> Agent Convergence:** `/deploy` page (`site/src/pages/deploy.astro`) pairs the 1-click browser button directly next to `kokumi describe --format onboarding-skill`, explaining truthfully when each path fits best and preserving `Live` vs. `Planned` registry accuracy until verified end-to-end on a clean Cloudflare account.

*Why couldn't the version below perceive this?* The standard professional overlooked Rust build timeouts inside Cloudflare build containers (solved via pinned `cf-deploy` branch/prebuilt WASM), didn't define fail-closed `BootstrapState` guards against empty salts, and omitted zero-secret root verification status.

### Move 37
Pair the **Prebuilt `cf-deploy` Branch (~20s Zero-Compile Button)** with a **Signed One-Time Activation Token Handoff to `kokumi attach`**:
- When someone deploys via Cloudflare's button, Cloudflare generates a random secret (`BOOTSTRAP_SECRET` or `READ_TOKEN`) inside their dashboard, meaning their local laptop *doesn't* yet have `~/.config/kokumi/config.json` wired to inspect `kokumi moved` or `kokumi health`.
- Add `kokumi attach <worker-url>` in `cli/` (reading the token once via prompt/stdin/env without shell-history leaks, writing mode-`600` config, calling `GET /api/v1/health` + `GET /api/v1/privacy` to verify salt + schema + CORS + free-tier quotas, and emitting the exact snippet status) — so a user can deploy in 20 seconds via the browser button on Wednesday *and* snap Claude Code / Codex onto it on Thursday with **one** command and zero rework.

*Why couldn't the version below perceive this?* The top-tier professional still treated "1-click browser deploy" and "terminal coding agent CLI" as forked paths that never meet cleanly afterward, missing how `kokumi attach <worker-url>` + prebuilt `cf-deploy` turns browser onboarding into an effortless funnel *into* the full AX CLI ecosystem.
