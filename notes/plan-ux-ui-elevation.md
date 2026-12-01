# Plan — UX/UI Phase: Usability, Ontology & Design Elevation

Target scope:
1. Resolve the three tabled Phase 1A CLI usability/ontology items (**Issues #4, #6, #8** from `self-critic`):
   - **#4:** Completed-day anchor for `--since yesterday`, true N-day rolling sum comparison for `--since Nd`, and zero-filled trailing median windows
   - **#6:** Truthful, non-looping `fix` hints in `cli/src/domain/errors.rs` (grounded in live `registry.rs` status; never self-loop `kokumi health`)
   - **#8:** `<subcommand> --help` / `-h` and `--version` / `-V` across all CLI commands
2. Elevate the **self-hosted dashboard** (`dashboard/`) into a cohesive, deployable product UI (replacing `dashboard-01` boilerplate feel with real Kokumi ontology: confidence bands, "what moved" briefing banner, post scorecards, and single-command deploy).
3. Elevate the **marketing site** (`site/`) from single-column `max-w-3xl` prose stacks into an authoritative, scannable product showcase with unified visual design, working form backend, and live interactive proof.

---

## 1. The Ladder Results

### Problem Statement
Eliminate the remaining CLI day-window & help-flag friction (#4, #6, #8), and elevate both the self-hosted dashboard and the marketing site from "functional scaffolding" to cohesive, usable, unmistakable software.

### Viewpoint/Role
Principal Product Designer & Frontend/UX Architect uniting CLI ontology, dashboard data visualization, and marketing conversion design.

### Drunk & On Drugs
Add purple gradients, floating 3D blobs, and fake "+412% traffic!" marketing screenshots to `site/`; keep `kokumi moved --since yesterday` comparing 8:00 AM partial today against full yesterday (scaring users with fake `-80%` drops every morning); and leave `dashboard/` as an undeployable local Vite spike with `dashboard-01` placeholder layout.

### A standard professional
Fix `moved.rs` date math (target `today - 1` for `yesterday`, zero-fill missing days, sum N days for `--since Nd`), add `--version` and subcommand `--help` in `parse.rs`, prevent `health` from emitting `fix: "kokumi health"`. On `site/` and `dashboard/`, refine spacing, typography, dark-mode contrast, responsive grid layouts on the home page, and connect `ShellForm` to a lightweight Cloudflare Worker/D1 or email endpoint so waitlist/contact actually saves leads.

*Why the rung below couldn't perceive this:* It treated UI polish as CSS cosmetics and CLI usability as small edge-case bugfixes, missing that **how Kokumi thinks about data** (confidence bands, honest medians, "what moved" vs raw tables) is the actual UX across all three surfaces.

### A top tier professional
Unify **CLI, Dashboard, and Marketing Site** around **one shared visual and ontological system**:
1. **Fix CLI Ontology & Ergonomics (#4, #6, #8):**
   - **Window semantics (`WindowKind`):** Separate `CompletedDay(YYYY-MM-DD)` (`yesterday` = `utc_today - 1`, never partial `max_day`), `RollingRange { days }` (`--since 7d` sums `[T-7..T-1]` vs prior `[T-14..T-8]`), and `ExactDay(YYYY-MM-DD)`. Zero-fill every calendar day in the baseline span so dormant pages have true medians instead of non-zero-only medians.
   - **Context-aware error recovery (`ErrorContext`):** `api_err(err, failed_command)` takes the command that failed: if `kokumi health` failed with `api_unreachable`, `fix` tells the user to inspect their config URL / Cloudflare Worker status (`human: true`), never looping `kokumi health`. Every `fix` string referencing another command is unit-tested against `describe_payload()` so `fix` can never point to an unshipped command.
   - **Universal flags (`--help`, `-h`, `--version`, `-V`):** Parsed before subcommand dispatch so `<cmd> --help` returns structured JSON/Markdown help for that specific command and `--version` returns `cli_version` cleanly.
2. **Elevate `dashboard/` from `dashboard-01` spike to first-class self-hosted app:**
   - **Editorial telemetry aesthetic:** Crisp light-first surface (`oklch(0.985 0.002 250)`), deliberate semantic ink tokens for confidence bands (`verified-agent` vs `claimed-agent` vs `likely-person` vs `unknown`), tabular monospace numbers (`tabular-nums`), and an explicit **"What moved"** briefing strip above the fold (computed from the exact same `moved` rule as the CLI!).
   - **Zero-jank state & clarity:** Replace raw `board.notes` `<ul>` warnings with compact contextual status pills; show explicit empty/quiet states; add agent `page` / `.md` twin / `llms.txt` split inside `AgentPanel` (`dashboard/src/components/agent-panel.tsx`); package `dashboard/worker/` cleanly alongside the main install path.
3. **Elevate `site/` hierarchy, proof, and conversion:**
   - **Break the `max-w-3xl` monotony where structure calls for it:** Keep reading-longform docs at `max-w-3xl`, while giving the home hero, comparison bands, and `/demo` a purposeful `max-w-5xl` split/grid layout with live **interactive proof** (real edge request classification preview / live fixture chart / `kokumi describe` terminal output) right below the fold.
   - **Connect `ShellForm` (`site/src/components/shell-form.tsx`):** Replace the permanent `"This form is not connected to a sender yet"` error with a real Worker `POST /api/lead` endpoint (D1 `leads` table + Turnstile/rate limit), turning `/waitlist` and `/contact` into real working conversion paths.
   - **Playwright / headless browser visual & accessibility audit:** Capture desktop (`1440px`) and mobile (`375px`) screenshots of `/`, `/demo`, `/docs/quickstart`, and `dashboard/`, run `self-critic` on the rendered screenshots, and iterate until typography, contrast, rhythm, and mobile nav feel effortless.

*Why the rung below couldn't perceive this:* It kept CLI math, dashboard cards, and site copy in separate mental silos and never verified the rendered UI visually with real screenshots.

### Move 37
Make the **CLI, Dashboard, and Site share one live `theme + telemetry` vocabulary**: the marketing site's home page includes an interactive **"Ask Kokumi as an agent"** switcher beside the human dashboard preview—showing the exact `kokumi moved --since yesterday` JSON + `meaning` alongside the corresponding dashboard card and human chart—so visitors visually feel in 5 seconds why *"agent-friendly analytics"* is a fundamentally different category from Plausible or GA.

*Why the rung below couldn't perceive this:* It designed the marketing site for human eye-candy and the dashboard for charts, rather than making the *dual human + agent lens* the visual signature of the entire brand.

---

## 2. Core Data Structures & State Machines (Design First)

### 2.1 CLI Window & Error Context (`cli/src/domain/window.rs`, `cli/src/domain/errors.rs`)

```rust
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum BaselineMode {
    CompletedYesterday { today_utc: String }, // targets today - 1; zero-fills prior N days
    RollingNDays { days: u32, today_utc: String }, // sums [T-days .. T-1] vs [T-2*days .. T-days-1]
    ExactDate { day: String },                // single date vs trailing zero-filled days
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FailedCommand {
    Health,
    Moved,
    Post,
    Agents,
    Privacy,
    Other,
}
```
- `api_err(err: ApiError, origin: FailedCommand) -> CliOutput`: never emits `"kokumi health"` when `origin == FailedCommand::Health`.
- Unit test in `cli/src/domain/errors.rs`: every `fix` string naming a `kokumi <cmd>` must exist in `describe_payload().commands` with `status == "live"`.

### 2.2 Site Form Backend (`src/lead.rs` + `site/src/domain/form.ts`)

```ts
// site/src/domain/form.ts — existing state machine transitions from idle -> submitting -> done | error
// Connected to POST /api/lead (Worker D1 `leads` table: id, kind, email, payload_json, created_at)
```

### 2.3 Shared Visual Tokens (`site/src/styles/global.css` & `dashboard/src/index.css`)

- Shared semantic OKLCH palette (aligned across `site/` and `dashboard/`):
  - `--band-verified`: green-teal ink (`oklch(0.45 0.11 150)`)
  - `--band-claimed`: amber ink (`oklch(0.55 0.12 75)`)
  - `--band-person`: slate-blue ink (`oklch(0.45 0.09 250)`)
  - `--band-unknown`: muted neutral (`oklch(0.48 0.012 255)`)

---

## 3. Affected Files & 5,000-Char Split Boundaries

### CLI (`cli/src/`)
- `cli/src/domain/window.rs` & `cli/src/domain/moved.rs` — `BaselineMode`, zero-filled calendar baseline, `RollingNDays` sum comparison, `CompletedYesterday` (`now_epoch_secs` passed in so tests are deterministic)
- `cli/src/domain/errors.rs` — `FailedCommand` parameter breaking `health` self-loops; registry assertion test
- `cli/src/domain/parse.rs` — add `CliCommand::Version` (`--version`, `-V`) and `CliCommand::SubcommandHelp { name }` (`<cmd> --help`, `-h`), splitting flag helpers cleanly into `cli/src/domain/flags.rs` (`< 5,000` chars)
- `cli/src/domain/command.rs` — execute `Version` and `SubcommandHelp`, pass `now_epoch_secs` to `compute_moved`

### Dashboard (`dashboard/src/`)
- `dashboard/src/index.css` — unified Kokumi OKLCH + band tokens
- `dashboard/src/components/moved-banner.tsx` (< 3,500 chars) — "What moved" anomaly strip above `SectionCards`
- `dashboard/src/components/agent-panel.tsx` — add `page` / `.md` twin / `llms.txt` columns + confidence-band legend
- `dashboard/src/components/dashboard.tsx` & `section-cards.tsx` — replace raw `board.notes` dump with compact status bar; refine responsive spacing (`< 5,000` chars each)

### Site (`site/src/` & `src/lead.rs`)
- `site/src/styles/global.css` — unified tokens, container utilities (`max-w-5xl` landing/demo vs `max-w-3xl` longform prose), band pill utilities
- `site/src/pages/index.astro` & `site/src/components/hero-proof.tsx` (< 4,500 chars) — elevated hero + dual human/agent proof toggle
- `site/src/components/shell-form.tsx` & `src/lead.rs` (< 3,500 chars) — live `POST /api/lead` form submission + D1 `leads` table (`migrations/2026-12-xx-leads.sql`)

---

## 4. Verification Plan
1. `cargo test --manifest-path cli/Cargo.toml --offline` — tests for `CompletedYesterday` (ignoring partial today), `RollingNDays` 7d sums, zero-filled medians, `--version`, `<cmd> --help`, and non-looping `health` errors
2. `bun test --cwd site` & `bun run --cwd site build` — zero em dashes, all hypotheses unrendered, build green
3. `bun run --cwd dashboard test` & `bun run --cwd dashboard build` — dashboard aggregation & build green
4. `bun tools/file-size.ts` — 0 files over 5,000 characters
5. Visual QA: start `site/` and `dashboard/` dev servers, inspect desktop (`1440px`) + mobile (`375px`) screenshots via headless browser (`browser` subagent / Playwright), and run `self-critic` on the captures.

---

## 5. Open Decisions Before Building UX/UI Phase
1. **Form backend for `ShellForm`:** Store waitlist/contact leads in Kokumi's own D1 `leads` table via `POST /api/lead` (plus optional email webhook/Resend), or use a third-party form endpoint?
2. **Dashboard deployment model:** Should `dashboard/` build into a static route inside the main Kokumi Worker (e.g., `/_kokumi/` behind auth) or stay a separate companion Worker (`dashboard/worker/`) deployed via `kokumi deploy --dashboard`?
3. **Design direction confirmation:** Keep the crisp light-mode editorial-telemetry aesthetic (near-black ink on `oklch(0.985 0.002 250)` + `oklch(0.45 0.09 250)` accent, Geist + monospace), or explore a dark-first developer aesthetic?
