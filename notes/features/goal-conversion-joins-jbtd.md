# Fractal JTBD-Grid: Goal-to-Entry-Path Conversion Joins

## The Feature as a Vehicle (Reality Boundary)

**Goal-to-Entry-Path Conversion Joins** evaluates Kokumi's configured `goals` (`page_reached`, `component_submitted`, `tool_used`) against real visitor paths without cookies — joining each conversion to that visitor's **same-day earliest entry page, referrer host, and campaign tag**, while honestly disclosing cross-day or unlinked conversions.

**Codebase reality boundary today:**
- **Shipped:** `goals (name, kind, target, created_at)` table (`schema.sql`), `POST /api/v1/goals` (`src/write/goals.rs` with idempotency keys), `GET /api/v1/goals` (`src/read/goals.rs` returning definitions only), `kokumi goal add/list`, `views` table with `visitor` (`SHA-256(salt || day || ip || ua)`) and `views_visitor` index, `component_events (view, day, path, component, area, section, kind)`, and `tool_events (day, at, tool, outcome, visitor)`.
- **Missing:** Evaluating goal *counts* at all (today `GET /api/v1/goals` lists goal configs, not conversions!), joining `views` / `component_events` / `tool_events` onto the visitor's same-day `entry_path` / `entry_ref` / `entry_referrer_host`, honest `AttributedSameDay` vs. `UnattributedCrossDayOrNoVisitor` accounting, `GET /api/v1/goals/conversions`, `kokumi goals --conversions`, and Dashboard conversion tables.

---

## Behavioural Microeconomics (Glycogen, Cognition & Desire)

Swapping **money -> glycogen** and **consumption -> cognition & action**:
1. **Vanity-Metric Fatigue & Fiduciary Proof:** Traffic counts do not pay rent. A local wedding photographer (`webdesignvernon`), a SaaS founder, and Nadia's skeptical Growth Lead all ask the exact same question: *"Traffic went up — did anyone actually submit the contact form or sign up, and which post/referrer sent them?"*
2. **Privacy vs. Attribution Cross-Pressure:** Legal counsel bans cookies and persistent cross-day fingerprinting; Growth refuses tools that cannot tie signups back to blog posts or UTMs. Same-day rotating `visitor` hashes in D1 resolve this deadlock cleanly *within* a single UTC day — provided the product tells the truth about midnight boundaries.
3. **False-Attribution Regret:** Last-touch tools give `/contact` credit for converting visitors (`"100% of leads came from /contact!"`), blinding builders to the `/compare` or `/pricing` essay that actually brought them in from Google or Perplexity.
4. **The Deep Secret of Desire (Adaptation):** Seeing `"14 contact forms submitted, 8 entered on /vernon-wedding-packages from google.com"` settles ROI anxiety for a month. Quickly, the buyer adapts and asks: *which days/posts convert highest per visitor*, and *where did multi-page browsers drop off between entry and goal?*

---

## 1a. User & Consumer JTBD-Grids (Humans & Models)

### Consumer 1: The Small-Business Web Builder & Client ("Priya & Seasonal Local Business Owner")
Runs a seasonal local service site (e.g., wedding photographer on `webdesignvernon`); needs proof the site generates real inquiries.
- **Decision Makers / Peers:** Client paying monthly/project invoice who ignores analytics dashboards; rival agencies shipping bloated `$2k/mo` vanity PDFs.
- **Status Artifact:** Plain-English receipt line: `"14 quote forms this month — 8 entered via /portfolio from Google, 3 from Instagram."`
- **Desire Gap & Adaptation:** Expects conversion counts to prove the site works; next asks why inquiries dropped vs. last month, needing entry-page + referrer breakdowns.

1. **Current emotional state:** Defensive (Priya) and skeptical (Business Owner) — knows the form works technically, yet cannot prove which pages or channels actually brought inquiries without GA4 cookies.
2. **Attributed material conditions:** `goals` table stores definitions (`component_submitted`), `views` + `component_events` store the raw hits, yet `GET /api/v1/goals` returns zero conversion counts and zero entry-path attribution (`kokumi-jbtd-grid.md` Persona 4 `[GAP]`).
3. **Target emotional state:** Quiet commercial credibility — shows exact lead outcomes tied to real landing pages and Google/social sources with zero cookie banners.
4. **Attributed goal conditions:** Evaluated conversions joined to earliest same-day entry `path`, `referrer_host`, and `ref`, formatted cleanly for both the operator board and zero-jargon client receipts.

### Consumer 2: The Privacy-Accountable SaaS Lead ("Nadia")
Replacing GA4 across a 12-person B2B SaaS; caught between Legal (`no cookies`) and Growth (`need signup attribution`).
- **Decision Makers / Rivals:** Legal counsel auditing `schema.sql`; Growth lead threatening to re-install GA4/PostHog unless signup sources work.
- **Status Artifact:** An audit-clean schema diff (`0` persistent IDs, daily salt rotation intact) paired with an entry-page-to-`signup` conversion table.
- **Desire Gap & Adaptation:** Wants Growth off her back without breaking GDPR; adapts and next audits conversion rate *per 100 entry views* by post and campaign.

1. **Current emotional state:** Guarded and cross-pressured — cannot finish the GA4 sunset while Growth still needs another tool to see which blog post or LLM referral triggered signups.
2. **Attributed material conditions:** Kokumi stores `visitor` per view and links `component_events.view -> views.view`, yet no Worker route evaluates goal rules against entry views.
3. **Target emotional state:** Principled consensus — Legal signs off on cookie-free daily hashes, while Growth sees exact same-day landing-page and AI/search-source conversion tables.
4. **Attributed goal conditions:** Cookie-free same-day joins across all 3 goal kinds (`page_reached`, `component_submitted`, `tool_used`), with an explicit `attribution_window: "same-utc-day"` honesty label so nobody misrepresents multi-day funnels.

### Consumer 3 (Model / Agent): The Autonomous CRO & Product Agent ("Claude / Codex Operator")
Audits whether recent blog posts, `/vs/*` pages, or on-site tools actually drive signups or form submissions.
- **Peers / Principal:** Its human founder (who drops an agent that hallucinates conversion lift or joins across unsanitized paths).
- **Status Artifact:** Bounded JSON mapping each `goal` -> top converting `(entry_path, entry_referrer_host, entry_ref)` rows with explicit unattributed counts.
- **Desire Gap & Adaptation:** Prefers exact causal step counts (`same_day_entry_match` vs. `direct_on_goal` vs. `unattributed`) over smoothed percentages.

1. **Current emotional / preference state:** Frustrated by missing signal — can create goals via `kokumi goal add`, yet calling `GET /api/v1/goals` only echoes back the rule definitions, forcing blind heuristics on raw views.
2. **Attributed material conditions:** No `/api/v1/goals/conversions` route exists; evaluating `tool_used` vs. `component_submitted` requires fetching unbounded daily raw tables and burning `--budget`.
3. **Target emotional / preference state:** Closed-loop product intelligence — measures exact landing-page conversion yield per essay/channel in one `--budget`-safe JSON query (`kokumi goals --conversions`) and suggests high-leverage copy edits.
4. **Attributed goal conditions:** Pre-joined Worker response with discriminated `AttributionBasis` counts, conversion-rate floor guards (`min_entries`), and `{"untrusted": "..."}` sanitization on every path, referrer, and ref tag.

---

## 1b. Owner JTBD-Grid (Mackenzie / MBSI)

Mackenzie relies on `webdesignvernon.com` (and client gaps like the seasonal wedding photographer) to test agency-grade value at `$0`.
- **Decision Makers / Rivals:** Competing against Plausible Custom Events/Goals and DataFast ("revenue/goal attribution"), without losing Kokumi's zero-cookie integrity.
- **Status Artifact:** Real local-client win ("Photographer saw 11 wedding inquiries traced back to `/vernon-elopements` from Google at `$0/mo`").
- **Desire Gap & Adaptation:** Proving ROI closes agency churn and creates unmistakable word-of-mouth among freelance devs; next powers `Public Share Links` (`ClientReceipt`) and `Agency Boards`.

1. **Current emotional state:** Impatient to prove business ROI — counting pageviews is table stakes, whereas proving *which page caused an inquiry* turns Kokumi into a tool clients actually care about.
2. **Attributed material conditions:** The `goals` schema and `views_visitor` index were specifically designed for this join, yet `src/read/goals.rs` stops at listing definitions.
3. **Target emotional state:** Concrete market pull — builders and local business owners point to Kokumi conversions as the reason they kept an analytics setup live.
4. **Attributed goal conditions:** Zero-migration `GET /api/v1/goals/conversions` shipping accurate same-day entry joins across all 3 goal kinds, ready to render inside client share receipts and agency boards.

---

## 1c. Builder & Maintainer JTBD-Grid (Coding Agent)

The agent implementing pure join logic in `src/read/goal_conversions.rs`, CLI formatting in `cli/src/domain/goals.rs`, and Dashboard funnel cards.
- **Principal / Constraints:** `AGENTS.md` (hexagonal modules `< 5,000` chars, discriminated unions, explicit state machines, Bun only, CSS Grid), strict privacy contract (zero new cross-day identifiers, no raw IPs).
- **Status Artifact:** Deterministic SQL + Rust unit tests covering multi-step same-day paths (`/blog -> /pricing -> /signup`), direct-to-goal hits, UTC midnight splits, duplicate form clicks per `view`, and `NULL` visitors.
- **Desire Gap & Adaptation:** Must prevent `component_events` (`n` clicks on one form) or double page reloads from inflating conversion counts cleanly.

1. **Current emotional / operational state:** Careful about edge-case SQL bugs and privacy promises — naive `JOIN views ON visitor` duplicates rows if a visitor viewed 6 pages, multiplying conversions by 6x!
2. **Attributed material conditions:** `views` has multiple rows per `(day, visitor)`, `component_events` stores per-`view` counts (`n`), and `tool_events` uses `(day, at, visitor)` without a `view` FK.
3. **Target emotional / operational state:** Clean relational discipline — resolve each `(day, visitor)` to its unique earliest `views` row (`MIN(at)` / deterministic tie-break), deduplicate per-view conversions (`>= 1` vs. raw count), and categorize every conversion explicitly via `AttributionBasis`.
4. **Attributed goal conditions:** Zero-migration query module, explicit `AttributionBasis` discriminated union, low-sample denominator floors, and clean `cli` / `dashboard` parity under `5,000` chars/file.
