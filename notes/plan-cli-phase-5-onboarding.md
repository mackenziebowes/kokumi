# Plan — CLI Phase 5: Onboarding & Distribution

Target scope from [kokumi-cli-design.html](file:///home/mpb/dev/projects/kokumi/notes/kokumi-cli-design.html) §6, §7, §8, §9, §14:
- Onboarding commands as an explicit idempotent state machine: `init`, `deploy`, `snippet`, `verify`, `import umami|plausible`, `goal add`, `digest on`, handover
- Write safety: `--dry-run` + `--idempotency-key` on every write command
- Dual-skill architecture: **Onboarding skill** (high trust, steps 1–8, drops higher tokens at handover) + **Read skill** (read-only)
- Supply-chain distribution: signed release binaries + SHA-256 checksums + GitHub release pipeline

---

## 1. The Ladder Results

### Problem Statement
Design the end-to-end onboarding workflow (`init` through `handover`) and binary distribution so a non-developer's assistant (Muse, Duet, Dots, Grok Bot) can set up Kokumi for a real site in one guided run, pause cleanly only for true human steps, and drop all elevated credentials afterward.

### Viewpoint/Role
Developer-Experience & Onboarding Systems Architect designing an agent-driven installer for autonomous assistants and small-business owners.

### Drunk & On Drugs
Ship a `curl https://kokumi.io/install.sh | sh` script that prompts interactively on stdin (hanging cron jobs forever), stores the user's Cloudflare Global API Key in `~/.config/kokumi/config.json` in plaintext, asks the LLM to hand-edit `wrangler.jsonc`, and prints the new read/admin tokens to stdout so they live forever in the chat transcript.

### A standard professional
Implement `kokumi init` (writes mode-600 config and generates tokens), `kokumi deploy` (shells out to `wrangler` to create D1 + deploy Worker + run `schema.sql`), `kokumi snippet` (prints `<script src="/visit.js" defer></script>` plus platform instructions), `kokumi verify` (fires a synthetic `/api/hit` and checks `/api/v1/views`), `kokumi import`, `kokumi goal add`, and `kokumi digest on` (prints crontab/scheduler snippet). Publish binaries via GitHub Releases with `sha256sum`.

*Why the rung below couldn't perceive this:* It ignored crash recovery (what if Cloudflare auth expires at step 2?), forgot that `kokumi-cli-design.html` requires write idempotency + `--dry-run`, didn't separate onboarding trust from daily read trust, and left `visit.js` hosting undefined for non-Cloudflare-asset sites (Shopify, Squarespace, WordPress).

### A top tier professional
Model onboarding as a **persistent, resumable, privilege-shedding state machine** (`OnboardingState`):
1. **Explicit `OnboardingStep` state machine persisted in site state (`.kokumi/onboarding.json` or `~/.config/kokumi/state/<site>.json`, mode 600):**
   - States: `Uninitialized -> ConfigInitialized -> WorkerDeployed -> SnippetReady -> BeaconVerified -> Imported(optional) -> GoalsConfigured(optional) -> DigestScheduled -> HandedOver`.
   - Every command checks current state, skips with `status: "already_done"` if already completed (unless `--force`), and returns `human: true` + exact action when blocked on a human (`wrangler login`, pasting snippet into CMS, confirming goals).
   - **Zero credential retention:** `kokumi deploy` wraps `wrangler` in a child process and never persists Cloudflare OAuth/API tokens in Kokumi config.
   - **Write token handover:** `init` generates a short-lived `write`/`admin` bootstrap token separate from the `read` token; `kokumi handover` (step 8) revokes/drops the local write/admin tokens from config, installs/emits the read skill, and verifies the remaining config holds *only* the `read` token.
2. **Same-origin vs external-origin `visit.js` clarity (`snippet` + Worker):**
   - Today Kokumi serves static `ASSETS` (`wrangler.webdesignvernon.jsonc`), where `/visit.js` is same-origin. For Squarespace/Wix/Shopify/WordPress/Next.js users, Kokumi either sits on a custom Cloudflare route in front of their origin *or* serves `/visit.js` from an analytics subdomain (e.g. `kkm.theirdomain.com/visit.js` with `data-api` + strict CORS allowlist). `kokumi snippet --platform <name>` renders the exact instructions for that platform and embeds the canonical `visit.js` asset directly from the repo.
3. **Every write supports `--dry-run` and `--idempotency-key`:**
   - `goal add`, `import`, and `deploy` accept `--dry-run` (returns exact planned mutations/SQL/HTTP calls without side effects) and `--idempotency-key <key>` (auto-generated UUIDv4 if absent, echoed in `SuccessEnvelope`, stored server-side on D1 `idempotency_keys` for `POST /api/v1/goals` & `POST /api/v1/import`).
4. **Reproducible, signed supply chain:**
   - GitHub Actions release workflow builds static `x86_64-unknown-linux-musl`, `aarch64-unknown-linux-musl`, `x86_64-apple-darwin`, `aarch64-apple-darwin` binaries, signs `SHA256SUMS` (e.g. `cosign` / `minisign`), and generates the **Onboarding Skill** from `kokumi describe --onboarding-skill` so docs and skills stay single-sourced.

*Why the rung below couldn't perceive this:* It assumed onboarding runs once without failure, ignored how external CMS users actually serve `visit.js`, and kept write/admin privileges lying around after setup.

### Move 37
Make onboarding **environment-probing and self-healing**: before running `deploy` or printing `snippet`, `kokumi probe <domain>` inspects DNS/headers/HTML of the user's live site (detecting Cloudflare proxy status, Squarespace/Shopify/WordPress/Next.js headers, existing GA/Plausible/Umami tags, and whether `visit.js` is already present) and automatically picks the optimal integration path (Cloudflare route vs subdomain CORS) and pre-suggests starter goals (`"contact_form"`, `"signup"`). Even better: `kokumi handover` runs a live self-test confirming the read-only token returns `403 Forbidden` on `POST /api/v1/goals`—proving least-privilege by construction before finishing.

*Why the rung below couldn't perceive this:* It still treated onboarding as a fixed 8-step script asking the user what CMS they use instead of inspecting the live target first.

---

## 2. Core Data Structures & State Machines (Design First)

### 2.1 Onboarding State Machine (`cli/src/domain/onboard.rs`)

```rust
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum OnboardStage {
    Uninitialized,
    Initialized,
    Deployed,
    SnippetPrinted,
    Verified,
    Imported,
    GoalsAdded,
    DigestEnabled,
    HandedOver,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OnboardStateFile {
    pub site: String,
    pub domain: Option<String>,
    pub stage: OnboardStage,
    pub completed_steps: Vec<String>,
}
```

### 2.2 Write Guard & Goals/Import Contracts

```rust
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct WriteOptions {
    pub dry_run: bool,
    pub idempotency_key: String, // auto-generated if not passed; echoed in response
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum GoalKind {
    PageReached,
    ComponentSubmitted,
    ToolUsed,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct GoalDef {
    pub name: String,
    pub kind: GoalKind,
    pub target: String, // e.g. "/thanks" or "waitlist_submit" or "php-check"
}
```

### 2.3 D1 Tables (`schema.sql` + migration)

```sql
CREATE TABLE IF NOT EXISTS goals (
  name TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('page_reached', 'component_submitted', 'tool_used')),
  target TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT PRIMARY KEY,
  route TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  response_json TEXT NOT NULL
);
```

---

## 3. Affected Files & 5,000-Char Split Boundaries

### Worker (`src/`) + Assets
- `assets/visit.js` (or `static/visit.js`) — canonical minimal beacon script referenced by `snippet` and `/docs/quickstart` (fixes the missing `/visit.js` gap!)
- `schema.sql` & `migrations/2026-12-xx-goals-idempotency.sql` — `goals` and `idempotency_keys` tables
- `src/write.rs` + `src/write/goals.rs` + `src/write/import.rs` (< 4,500 chars each) — `POST /api/v1/goals` (requires `TokenScope::Write`) and `POST /api/v1/import` (Umami/Plausible CSV/JSON bulk upsert into `visits`/`hits`, idempotent)

### CLI (`cli/src/`)
- `cli/src/domain/onboard.rs` (< 4,500 chars) — `OnboardStage` state machine, idempotent step checks, `handover` credential-stripping logic
- `cli/src/domain/snippet.rs` (< 3,500 chars) — platform templates (`squarespace`, `wix`, `wordpress`, `shopify`, `nextjs`, `astro`, `html`) + embedded `visit.js`
- `cli/src/domain/write_opts.rs` (< 2,500 chars) — `WriteOptions`, `--dry-run`, `--idempotency-key`
- `cli/src/domain/import.rs` (< 4,500 chars) — Umami and Plausible export parsers mapped into normalized rows
- `cli/src/domain/goals.rs` (< 3,000 chars) — `GoalDef`, `GoalKind`, `kokumi goal add`
- `cli/src/domain/digest.rs` (< 2,500 chars) — `kokumi digest on` outputting cron/scheduler snippet (never installs a daemon silently)
- `cli/src/adapters/wrangler.rs` (< 4,000 chars) — `DeployPort` wrapping `wrangler` (`d1 create`, `d1 execute`, `secret put`, `deploy`), never persisting CF credentials
- `cli/src/adapters/config_fs.rs` — add `save()` (enforces `chmod 0600` on Unix) + state file persistence + `drop_elevated_tokens()` for handover
- `cli/src/domain/registry.rs` & `cli/src/domain/skill.rs` — add onboarding commands + `--onboarding-skill` generator

### Release & CI (`.github/workflows/`)
- `.github/workflows/release-cli.yml` — cross-compiled binaries, `SHA256SUMS`, cosign/minisign signature, GitHub Release upload

---

## 4. Verification Plan
1. `cargo test --manifest-path cli/Cargo.toml --offline` — state-machine transition tests (`OnboardStage`), `--dry-run` no-op tests, Umami/Plausible importer parser tests, handover token-drop verification
2. `cargo test` (root Worker crate) — `goals` + `idempotency_keys` tests
3. `bun tools/file-size.ts` — 0 files over 5,000 characters
4. End-to-end staging test: run `init -> deploy -> snippet -> verify -> goal add -> digest on -> handover` against a preview Worker (`wrangler.preview.jsonc`), confirming `handover` drops write/admin keys and leaves only the read key.

---

## 5. Open Decisions Before Building Phase 5
1. **`visit.js` cross-origin vs same-origin:** Should `visit.js` live in this repo and support `data-endpoint="https://analytics.example.com"` with CORS on `/api/hit`, `/api/engaged`, `/api/events` (essential for Shopify/Squarespace/Wix), or require a same-origin Cloudflare route?
2. **Defer `import` + `goal add` to v1.1 or keep in Phase 5?** Cutting `import` and `goal add` out of the first v1 onboarding cut makes `init -> deploy -> snippet -> verify -> handover` much faster to ship and test.
3. **Config file format & keychain:** Keep `~/.config/kokumi/config.json` (chmod `0600`) as the universal baseline (works cleanly in headless sandboxes like Muse/Grok Bot where OS keychains don't exist), with optional OS keychain integration later?
4. **Release signing tool:** `minisign` (lightweight, single tiny key) vs `cosign` (OIDC keyless GitHub Actions)?
