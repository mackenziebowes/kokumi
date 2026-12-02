# The Ladder Results: Goal-to-Entry-Path Conversion Joins

---

## Pass 1 — Key Vehicle Traits (Be, Do, Have)

### Problem Statement
Define the key vehicle traits that **Goal-to-Entry-Path Conversion Joins** must signal (Be, Do, Have) for each player: the User/Consumer (humans and AI agents), the Owner (Mackenzie / MBSI), and the Builder/Maintainer (coding agents).

### Viewpoint/Role
Consumer Psychologist

### Drunk & On Drugs
Tell every user `"Goal Attribution Active!"` while crediting the conversion page itself (`100% of /signup goals entered on /signup!`), or extend cookie-less probabilistic "device fingerprinting" across 30 days using screen width + language + timezone (`screen || language`) so you break your own `Zero-Cookie Privacy` promise just to copy GA4's 30-day lookback window! Multiply multi-click submits so tapping a submit button twice counts as 2 conversions.

### A standard professional
Add `GET /api/v1/goals/conversions?days=14` joining goal events (`page_reached`, `component_submitted`, `tool_used`) onto same-day `views` by `visitor` to find the earliest entry `(path, ref, referrer_host)`, return top converting entry paths per goal, expose `kokumi goals --conversions`, and add a Goals Conversion card to `dashboard/`.
- **User (Be / Do / Have):** *Be* ROI-informed; *Do* check which landing pages and channels drive conversions; *Have* a conversion table per goal.
- **Owner (Be / Do / Have):** *Be* competitive on funnel outcomes; *Do* close a key `[GAP]` for Growth & Agency personas; *Have* queryable conversion attribution without cookies.
- **Builder (Be / Do / Have):** *Be* accurate; *Do* group earliest view per visitor and join all 3 goal kinds; *Have* clean tests.

*Why couldn't the version below perceive this?* The drunk version either delivered useless last-page tautologies (`/signup -> /signup`) or violated Kokumi's core privacy boundary with pseudo-fingerprinting across days.

### A top tier professional
Understand the central psychological tension: **honesty about what privacy permits**. Because Kokumi's visitor key rotates every UTC midnight (`SHA-256(salt || day || ip || ua)`), attribution is *same-UTC-day by construction* — a visitor who enters on Tuesday and submits on Wednesday appears unlinked to Tuesday's landing page. If a tool hides that limitation, the user discovers an apparent bug ("why did 3 conversions say `(direct)`?") and loses trust; if it names the truth cleanly, Legal and Growth both trust it.
- **Human Users (Priya / Client / Nadia):**
  - **Be:** A *grounded decision-maker* connecting content/campaigns directly to real business outcomes without surveillance guilt.
  - **Do:** See *both* multi-step journeys (`Landed on /guide -> Converted on /contact`) and direct conversions (`Landed straight on /contact`) side by side, plus an honest `Same-Day Window` badge explaining why late-night/cross-day conversions read `Unattributed`.
  - **Have:** A per-goal funnel showing `Total Conversions`, `Same-Day Assisted Entries` (by `entry_path`, `entry_referrer_host`, `entry_ref`), `Direct-on-Goal`, and `Unattributed` — ready for zero-jargon client receipts.
- **Model / Agent Consumers:**
  - **Be:** A *causally honest strategist*.
  - **Do:** Compute entry-path conversion efficiency (`conversions / entry_views`) without falling for small-sample luck (`1 view, 1 conversion = 100%!`) or conflating double-clicks with multiple leads.
  - **Have:** Structured JSON with `AttributionBasis`, `deduplicated_visitors`, entry denominators (`entry_views` per `(path, ref)`), and `{"untrusted": "..."}` sanitization.
- **Owner (Mackenzie / MBSI):**
  - **Be:** The *proof that cookie-free analytics still proves ROI*.
  - **Do:** Arm freelance builders (`webdesignvernon`) and SaaS teams with undeniable cause-and-effect numbers at `$0`.
  - **Have:** Real client case-study numbers directly fueling Agency Share Links and future cross-site recommendations.
- **Builder / Maintainer:**
  - **Be:** A *privacy-and-dedup invariant enforcer*.
  - **Do:** Never multiply conversions when joining 1:N `views`, never cross UTC day boundaries, and treat all 3 goal kinds uniformly via a single join pipeline.
  - **Have:** Explicit `AttributionBasis` discriminated unions, `min_entries` rate floors, and strict `< 5,000` char modules.

*Why couldn't the version below perceive this?* The standard professional joined conversions without exposing conversion *rate* (raw conversion counts alone make a 10,000-visit homepage beat a high-converting 80-visit `/vs/plausible` page) and forgot to disclose UTC-day boundaries when linking fails.

### Move 37
Expose **Two-Horizon Entry Attribution (`Assisted Entry` vs. `Entry Yield`)** plus **Dead-End Friction Detection** right inside the goal conversion ledger:
- Instead of merely ranking entry pages by raw conversion volume (which always rewards `/` homepage even when `/` converts poorly), compute **Goal Yield per 100 Entry Views** (`BelowFloor` if `entry_views < 20`) AND surface **`High-Drop Assist Pages`**: pages visitors *land on* that rank near zero on direct goals, *yet frequently precede a conversion later in the same session* (`entry_path != goal_path`).
- Even sharper for **AI traffic (`ai-traffic` x `goals`):** join `entry_referrer_host` (`chatgpt.com`, `perplexity.ai`, `claude.ai`) directly through the conversion ledger so users finally answer the golden 2026 question: **"Do AI-referred humans actually convert better than Google searchers?"** — zero cookies, one query, directly inside Kokumi.

*Why couldn't the version below perceive this?* The top-tier professional still treated conversion joins as a static list of goal sources rather than cross-referencing `entry_views` (exposure denominator) and `entry_referrer_host` (AI vs. search vs. social) to prove channel conversion *efficiency*.

---

## Pass 2 — Implementation Architecture (Data Types, Interface, Error Handling, Guards)

### Problem Statement
How should I implement **Goal-to-Entry-Path Conversion Joins** (data types, interface, error handling, guards) across Kokumi's Rust Worker (`src/`), Rust CLI (`cli/`), and Dashboard (`dashboard/`)?

### Viewpoint/Role
Superintelligent Coding Agent

### Drunk & On Drugs
Run `SELECT g.name, v_entry.path, COUNT(*) FROM goals g JOIN views v_goal JOIN views v_entry ON v_entry.visitor = v_goal.visitor` (cross-joining without same-day matching or `MIN(at)`, causing Cartesian $N^2$ row explosions on visitors with 10 pageviews!), store user emails in `views` to make multi-day attribution work, and let `kokumi goals --conversions` fail on `NULL` `visitor` rows from `tool_events`.

### A standard professional
1. Add `GET /api/v1/goals/conversions?days=14&goal=<opt>` in `src/read/goal_conversions.rs`.
2. Load `goals`, fetch earliest same-day `(day, visitor)` view `(entry_path, entry_ref, entry_referrer_host, min_at)` in the window, and match events per goal `kind`:
   - `page_reached`: `views WHERE path = goal.target`
   - `component_submitted`: `component_events` joined to `views` on `view`
   - `tool_used`: `tool_events WHERE tool = goal.target AND outcome = 'ok'` matched on `(day, visitor)`
3. Aggregate counts by `(goal, entry_path, entry_ref, entry_referrer_host)` and return JSON.
4. Add `--conversions` to `cli/` goals handler and render conversion rows in `dashboard/`.

*Why couldn't the version below perceive this?* The drunk version created Cartesian fan-out bugs, ignored `NULL` visitors, and broke privacy invariants.

### A top tier professional
Architect around **1:1 earliest-view resolution in SQL/RAM, strict same-UTC-day attribution boundaries, visitor deduplication, and low-sample rate guards** (`< 5,000` chars per file):

1. **Deduplicated First-Touch Entry Subquery / Map (`src/read/goal_conversions.rs`):**
   - Query A (Goal definitions): `SELECT name, kind, target FROM goals ORDER BY created_at DESC LIMIT 200`
   - Query B (All entry candidates in window via `views_day`):
     `SELECT day, visitor, path, ref, referrer_host, at FROM views WHERE day >= ?1 AND visitor IS NOT NULL ORDER BY day, visitor, at ASC LIMIT 50000`
   - In Rust RAM, fold `B` in one $O(V)$ pass into:
     - `first_view: HashMap<(&str, &str), EntryTouch>` keyed by `(day, visitor)` keeping earliest `at` (`EntryTouch { path, ref_tag, referrer_host, at }`).
     - `entry_denominators: HashMap<(&str, &str, &str), u64>` counting unique `(day, visitor)` entries per `(entry_path, entry_ref, entry_referrer_host)` so conversion yield never divides by multi-pageviews!
   - Then load matching conversion events only for configured goal targets:
     - `page_reached`: from `views` rows matching configured `page_reached` targets (deduped per `(goal, day, visitor)` when `visitor.is_some()`).
     - `component_submitted`: bounded `component_events` rows (`WHERE day >= ?1 AND kind = 'submit'` or goal's target convention) joined by `view -> views` (`day, visitor, path`).
     - `tool_used`: bounded `tool_events` (`WHERE day >= ?1 AND tool IN (...)`) matched on `(day, visitor)` preferring `entry.at <= tool.at`.

2. **Core Discriminated Unions & Types (`src/types/goal_conversion.rs`):**
   ```rust
   #[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
   #[serde(rename_all = "kebab-case")]
   pub enum AttributionBasis {
       SameDayAssisted,       // entry_path != goal_path, matched on (day, visitor)
       SameDayDirectOnGoal,   // entry_path == goal_path
       UnattributedNoVisitor, // visitor NULL or missing prior same-day view (e.g. UTC midnight)
   }

   #[derive(Debug, Clone, Serialize, Deserialize)]
   #[serde(tag = "status", rename_all = "kebab-case")]
   pub enum YieldRate {
       BelowFloor { min_entries: u64, entry_visitors: u64 },
       Measured { per_100_entries: u32, entry_visitors: u64 },
   }

   #[derive(Debug, Clone, Serialize, Deserialize)]
   pub struct GoalEntryRow {
       pub entry_path: String,          // CLI wraps in untrusted(...)
       pub entry_ref: String,
       pub entry_referrer_host: String,
       pub basis: AttributionBasis,
       pub conversions: u64,            // deduplicated by (goal, day, visitor)
       pub raw_events: u64,             // preserves double-submit transparency
       pub yield_rate: YieldRate,
   }
   ```

3. **Guards & Invariants:**
   - **Privacy Guard:** Never synthesize cross-day attribution; surface `"attribution_window": "same-utc-day"` in payload `note`.
   - **Double-Click Deduplication Guard:** Count both `conversions` (unique `(day, visitor)` or `view` for that goal) and `raw_events`, so frantic double-taps on a contact form never masquerade as two leads.
   - **Low-Sample Rate Guard:** `YieldRate::BelowFloor { min_entries: 20 }` hides fake `100%` rates on 1-visit pages.
   - **No-Goals Fast Path:** If `goals` is empty, return immediately in 1 tiny D1 query (`total_d1_rows = 0` beyond goals) without scanning `views`!
   - **Security, Cost & CLI Parity:** Require `TokenScope::Read`, track D1 read budget (`limits.rs` / `Exit 5`), truncate >50k views with `truncated: true`, apply `--budget` in `kokumi goals --conversions`, and wrap `entry_path`/`entry_ref`/`entry_referrer_host` in `sanitize_untrusted`.

*Why couldn't the version below perceive this?* The standard professional overlooked 1:N row multiplication on `(day, visitor)` joins, lacked visitor deduplication for double-submits, skipped empty-goals fast-path quota protection, and omitted entry-visitor denominators for yield rate.

### Move 37
Treat **Visitor-Hash Coverage + First-Touch `entry_visitors` Caching** as first-class telemetry integrity signals:
- Because `RAW_IP_OPT_IN=false` never compromises visitor keying (`visitor` is strictly the ephemeral daily `SHA-256` hash), every site gets the exact same privacy-clean denominator `entry_visitors` (`COUNT(DISTINCT visitor)` per landing `(path, ref, referrer_host)`) alongside conversions.
- Group landing referrers in a secondary **Channel Rollup** (`AI Answer Engines`, `Search`, `Campaign /go/ & UTMs`, `Social`, `Direct`) computed right inside `/api/v1/goals/conversions` — so both a developer's coding agent *and* a non-technical wedding photographer share one unambiguous answer to *"Did ChatGPT or Google bring actual leads this week?"* while `raw_events` vs. `unique_conversions` doubles as a silent **broken-UX double-submit detector** when users mash slow buttons.

*Why couldn't the version below perceive this?* The top-tier professional still stopped at raw URL paths in the conversion table, missing that rolling entry paths up into clean Acquisition Channels (`AI` vs. `Search` vs. `Social` vs. `Campaign`) unlocks executive/client ROI clarity while comparing `raw_events` to `unique_conversions` turns form spam into an automatic UX health clue.
