# The Ladder Results: Read Time & Scroll Summary Route

---

## Pass 1 — Key Vehicle Traits (Be, Do, Have)

### Problem Statement
Define the key vehicle traits that **Read Time & Scroll Summary Route** must signal (Be, Do, Have) for each player: the User/Consumer (humans and AI agents), the Owner (Mackenzie / MBSI), and the Builder/Maintainer (coding agents).

### Viewpoint/Role
Consumer Psychologist

### Drunk & On Drugs
Add an "Engagement Grade: A++" badge driven by `AVG(visible_ms)` across raw `views` rows — where a single user who left a tab open in Safari while making dinner pushes the page average to `4 hours 12 minutes` — multiply it by `deepest_scroll` into a synthetic "Attention Coin" index, and render pulsing green heatmaps over screenshots you don't actually capture. Tell agents to rewrite headlines whenever average duration dips 5%.

### A standard professional
Add `GET /api/v1/reading?days=7` returning per-page `avg_visible_ms`, `avg_scroll_pct`, and `views` count computed in SQL `GROUP BY path`, expose `kokumi reading`, and add two numeric columns (`Avg Time`, `Avg Scroll`) to the dashboard's `Posts` / `Pages` table.
- **User (Be / Do / Have):** *Be* informed on page engagement; *Do* sort pages by time and scroll; *Have* average read duration and scroll depth per path.
- **Owner (Be / Do / Have):** *Be* feature-complete on `reading`; *Do* ship the missing summary route; *Have* parity with Plausible/Umami duration metrics.
- **Builder (Be / Do / Have):** *Be* fast and clean; *Do* run a SQL `AVG` aggregate query; *Have* typed JSON responses.

*Why couldn't the version below perceive this?* The drunk version confused spectacle and inflated numbers for utility, missing that one absurd `4h 12m` row destroys trust in the entire analytics tool.

### A top tier professional
Recognize that **arithmetic averages and missing `pagehide` beacons quietly turn time-on-page into fiction**. `POST /api/engaged` runs on `pagehide`, meaning mobile Safari kills, network drops, or ad-blocked beacons leave `visible_ms = 0, deepest_scroll = 0` indistinguishable from an instant bounce unless explicitly modeled — while backgrounded or split-screen forgotten tabs create extreme right-tail spikes. Design the vehicle around **Quantile Sobriety + Sample Disclosure**:
- **Human Users (Elena / Devon):**
  - **Be:** A *truth-seeking craftsperson* who knows the difference between a 4-minute read and an unclosed tab.
  - **Do:** Scan a page table and immediately trust whether readers finished the piece, skimmed, or left above the fold — without clicking into raw session logs.
  - **Have:** Median (`p50`) and upper-quartile (`p75`) active visible time (winsorized at a sane ceiling like `30 min`), median/p75 scroll depth, explicit **`Engaged Sample %`** disclosure (`beaconed / total_views`), and a plain-English **Reading Pattern** tag (`Deep Read`, `Fast Skim`, `Top Drop-off`, `Low Sample`).
- **Model / Agent Consumers:**
  - **Be:** A *statistically disciplined strategist*.
  - **Do:** Diagnose structural vs. traffic problems per page in one token-bounded query without downloading 50k raw `views` rows.
  - **Have:** Structured JSON separating `total_views`, `engaged_views` (`visible_ms > 0 || deepest_scroll > 0`), quantile distributions (`p25`/`p50`/`p75`), `winsorized_cap_ms`, and `{"untrusted": "..."}` paths.
- **Owner (Mackenzie / MBSI):**
  - **Be:** The *antidote to vanity engagement metrics*.
  - **Do:** Expose hidden D1 engagement truth already collected by `visit.js` and flip `reading` from `partial` to `live` across `features.ts` and `dashboard/`.
  - **Have:** Quantile depth signals ready to feed cross-site benchmarked scorecards (`notes/kokumi-monetization.html`).
- **Builder / Maintainer:**
  - **Be:** A *statistically and quota-conscious engineer*.
  - **Do:** Protect D1 read budgets on large windows and keep distribution math pure and unit-tested.
  - **Have:** A single quantile/histogram module shared between Worker and CLI tests, zero schema migrations, and strict `< 5,000` char files.

*Why couldn't the version below perceive this?* The standard professional trusted SQL `AVG()`, unaware that skewed dwell times and dropped `pagehide` beacons make means systematically untrustworthy on real web traffic.

### Move 37
Stop reporting read time and scroll as two detached averages and fuse them into a **Velocity-vs-Depth Diagnostic Quadrant** paired with **Reading-Time Reality** (what the user's attention actually implies about *how* the page was consumed):
- Scroll alone misleads (`90% scroll in 9 seconds` = frantic scanning / hunting a code snippet, *not* "90% read!"). Time alone misleads (`3 minutes at 18% scroll` = distracted hero or stuck above the fold).
- Classify each above-floor page directly into four intuitive behavioural modes (`ReadingPosture`):
  - **`Digesting`** (`p50_scroll >= 65%` AND `p50_visible_ms >= 60s`): genuine deep reading.
  - **`ReferenceSkim`** (`p50_scroll >= 65%` AND `p50_visible_ms < 25s`): readers jumping straight to an answer, install command, or table (ideal for docs/CLI pages — *not* a failure!).
  - **`StalledHigh`** (`p50_scroll < 35%` AND `p50_visible_ms >= 30s`): intrigued enough to read the intro/tool, then stopped scrolling.
  - **`EarlyExit`** (`p50_scroll < 35%` AND `p50_visible_ms < 15s`): message/audience mismatch at the fold.
- Surface this posture per page alongside **device split (`desktop` vs. `phone` medians)** so builders spot mobile layout/scroll friction immediately without staring at two ambiguous percentages.

*Why couldn't the version below perceive this?* The top-tier professional still presented *dwell time* and *scroll depth* side by side as separate columns, forcing the human and agent to mentally cross-reference two axes (`is 90% scroll at 8s good or bad?`) instead of encoding the interaction between speed and depth directly into the vehicle.

---

## Pass 2 — Implementation Architecture (Data Types, Interface, Error Handling, Guards)

### Problem Statement
How should I implement **Read Time & Scroll Summary Route** (data types, interface, error handling, guards) across Kokumi's Rust Worker (`src/`), Rust CLI (`cli/`), and Dashboard (`dashboard/`)?

### Viewpoint/Role
Superintelligent Coding Agent

### Drunk & On Drugs
Run `SELECT path, AVG(visible_ms), AVG(deepest_scroll) FROM views GROUP BY path` with no `WHERE day >= ?1` bound (full-table D1 scan burning free-tier reads on every load), never cap `visible_ms` (allowing a `9,999,999ms` forged `POST /api/engaged` payload to poison stats), return unescaped `path` strings straight to CLI stdout, and hardcode a different percentile approximation in TypeScript inside `dashboard/`.

### A standard professional
1. Add `GET /api/v1/reading?days=7` in `src/read/reading.rs` querying `SELECT path, visible_ms, deepest_scroll, device FROM views WHERE day >= ?1 LIMIT 50000`.
2. Compute median (`p50`) and `p75` in Rust per `path`, track `views` vs. `engaged_views`, cap `visible_ms` at `30 * 60_000` ms, and return sorted top pages.
3. Add `kokumi reading --since 7d` in `cli/` calling `/api/v1/reading`, sanitizing paths, and formatting JSON/Markdown.
4. Add `Read` / `Scroll` columns to `dashboard/` page tables reading from `/api/v1/reading`.

*Why couldn't the version below perceive this?* The drunk version scanned unbounded D1 history, trusted raw client-forged `visible_ms` inputs, and skipped quantile resistance and CLI sanitization.

### A top tier professional
Build around **zero-migration D1 windowed scans, integer-exact winsorized quantiles, and explicit sample/quota guards** (`< 5,000` chars per product file):

1. **Zero-Migration Bounded Query (`src/read/reading.rs`):**
   - Uses existing `views_day` index (`CREATE INDEX views_day ON views (day)`):
     `SELECT path, visible_ms, deepest_scroll, device FROM views WHERE day >= ?1 ORDER BY day DESC LIMIT ?2`
   - Default `days = 14` (`clamp 1..=90`), scan row ceiling `MAX_SCAN_ROWS = 50_000` with `truncated: bool` surfaced loudly whenever hit (plus optional `?path=/exact` filter pushed into SQL `WHERE day >= ?1 AND path = ?2` so deep-diving one URL never triggers `50,000`-row truncation).

2. **Core Discriminated Unions & Types (`src/types/reading.rs` + CLI mirror):**
   ```rust
   pub const MAX_VISIBLE_MS_CAP: u64 = 1_800_000; // 30-min outlier ceiling

   #[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
   #[serde(rename_all = "kebab-case")]
   pub enum ReadingPosture {
       Digesting,      // p50_scroll >= 65 && p50_visible_ms >= 60_000
       ReferenceSkim,  // p50_scroll >= 65 && p50_visible_ms < 25_000
       ModerateRead,   // middle band
       StalledHigh,    // p50_scroll < 35 && p50_visible_ms >= 30_000
       EarlyExit,      // p50_scroll < 35 && p50_visible_ms < 15_000
       BelowFloor,     // engaged_views < 5
   }

   #[derive(Debug, Clone, Serialize, Deserialize)]
   #[serde(tag = "status", rename_all = "kebab-case")]
   pub enum DepthSummary {
       BelowFloor { min_engaged: u64, engaged_views: u64 },
       Measured {
           p50_visible_ms: u64,
           p75_visible_ms: u64,
           p50_scroll_pct: u8,
           p75_scroll_pct: u8,
           posture: ReadingPosture,
       },
   }

   #[derive(Debug, Clone, Serialize, Deserialize)]
   pub struct PageReadingRow {
       pub path: String,                 // CLI wraps in TextValue::untrusted(...)
       pub total_views: u64,
       pub engaged_views: u64,           // visible_ms > 0 || deepest_scroll > 0
       pub engaged_sample_pct: u8,
       pub summary: DepthSummary,
       pub by_device: DeviceDepthSplit,  // Option<Measured> for phone vs desktop
   }
   ```

3. **Beacon & Input Integrity Guards:**
   - **Outlier winsorization + write sanity:** Clamp stored/aggregated `visible_ms` at `MAX_VISIBLE_MS_CAP` (`1,800,000` ms) and `deepest_scroll` to `0..=100` (check `src/write.rs` `/api/engaged` handler too so absurd forged values are bounded at ingest).
   - **Zero vs. Missing `pagehide` Separation:** Compute `p50`/`p75` strictly over `engaged_views` (`visible_ms > 0 || deepest_scroll > 0`), while always returning `total_views` and `engaged_sample_pct` alongside so dropped mobile beacons never masquerade as `0s` bounces *and* silent drop-offs remain visible via coverage %.
   - **Low-Sample Guard:** Return `DepthSummary::BelowFloor` when `engaged_views < 5`.
   - **Auth, Cost & Prompt Guards:** Enforce `TokenScope::Read` (`401`/`403`), check `limits.rs` D1 budget (`Exit 5`), clamp `limit <= 200` on JSON output, apply `--budget` truncation in `kokumi reading`, and wrap `path` in `sanitize_untrusted`.

4. **Dashboard Surface (`dashboard/`):**
   - Fetch `/api/v1/reading?days=N` alongside counts (gracefully showing `"Upgrade Worker for per-page reading depth"` on `404`), render `p50` time + `p50` scroll + compact posture badge + sample `%` tooltip/subcell in CSS Grid with `tabular-nums` and zero eyebrows.

*Why couldn't the version below perceive this?* The standard professional didn't separate un-beaconed `0ms` views from engaged sessions, lacked single-path SQL pushdown (`?path=`) to dodge `50k` truncation on busy sites, omitted `phone` vs. `desktop` splits, and had no D1 budget/truncation guards.

### Move 37
Eliminate raw-row D1 scans on busy sites permanently by keeping `GET /api/v1/reading` **adaptive with a single-table quantile digest option**:
- Inside the Rust Worker, stream `views` using a **fixed-memory 12-bucket logarithmic time histogram** (`<5s, 5-15s, 15-30s, 30-60s, 1-2m, 2-5m, 5-10m, 10-30m`) + **10-bucket scroll decile counts** (`0..10..100`) per `(path, device)` instead of buffering 50,000 raw `(u64, u8)` structs in Worker RAM — keeping Worker memory $O(\text{unique paths})$ (~128 MB CF Worker ceiling safe even at 50k rows!).
- Expose a clean **`?path=/foo` + `?compare_prior=true` delta mode** returning period-over-period shift (`p50_visible_delta_ms`, `p50_scroll_delta_pct`) using completed days only (`[T-7..T-1]` vs. `[T-14..T-8]`), so `kokumi moved` and coding agents can immediately prove whether yesterday's copy/design edit actually deepened reading without polling raw views or running fragile client-side stats.

*Why couldn't the version below perceive this?* The top-tier professional buffered raw `Vec<(u64, u8)>` samples per path in Cloudflare Worker RAM (risking Worker OOM on traffic spikes) and treated reading depth as a static snapshot rather than a completed-day before/after delta engine tied to shipped edits.
