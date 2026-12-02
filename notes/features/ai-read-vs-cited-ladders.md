# The Ladder Results: AI Read-vs-Cited Per Page

---

## Pass 1 — Key Vehicle Traits (Be, Do, Have)

### Problem Statement
Define the key vehicle traits that **AI Read-vs-Cited Per Page** must signal (Be, Do, Have) for each player: the User/Consumer (humans and AI agents), the Owner (Mackenzie / MBSI), and the Builder/Maintainer (coding agents).

### Viewpoint/Role
Consumer Psychologist

### Drunk & On Drugs
Slap a glowing "AI Virality Score: 94/100 🔥" badge on every URL by dividing total bot User-Agent hits (including scrapers and spoofed `ClaudeBot` curls) by total pageviews, add an "AI Citation Revenue Estimator ($4,280/mo!)" with confetti, and auto-tweet "ChatGPT LOVES my blog!" every time `GPTBot` hits `/about`. Tell the owner it will "go viral on Product Hunt," tell the agent to hallucinate SEO tips from the score, and hardcode regexes directly inside the React table component.

### A standard professional
Add a "Read vs. Cited" table to the dashboard and a `kokumi citations` CLI subcommand listing each page's total AI bot hits alongside confirmed AI referrer visits (`chatgpt.com`, `perplexity.ai`, `claude.ai`) and a `clicks / reads` percentage column.
- **User (Be / Do / Have):** *Be* informed about AI traffic; *Do* sort pages by AI clicks; *Have* a per-page table showing reads, referrals, and click-through rate.
- **Owner (Be / Do / Have):** *Be* feature-complete on `ai-traffic`; *Do* flip the badge from `Partial` to `Live`; *Have* a differentiator against Plausible/Umami.
- **Builder (Be / Do / Have):** *Be* modular; *Do* add one API route and one table; *Have* unit tests for the endpoint.

*Why couldn't the version below perceive this?* The drunk version believed users want dopamine and inflated vanity scores, blind to the instant loss-aversion recoil technical publishers and agents feel the moment a metric smells fabricated.

### A top tier professional
A single `clicks / reads` percentage is psychologically poisonous because it blends training crawlers (`GPTBot` scraping for a future model) with live user-triggered retrieval (`OAI-SearchBot` / `Perplexity-User` answering a human *right now*), and mixes IP-verified truth with spoofed UAs. Design the vehicle around **Epistemic Precision + Lifecycle Clarity**:
- **Human Users (Marcus / Elena):**
  - **Be:** An *epistemically sober operator* who cannot be fooled by scraper noise or gaslit by flat JS pageviews.
  - **Do:** Glance at a page and immediately distinguish (1) *Training Harvest*, (2) *Live Retrieval*, and (3) *Human Return* (confirmed AI referral + time-ordered direct lift), then export a sponsor-safe receipt in one click.
  - **Have:** A per-page ledger rolling `.md` twins transparently under their canonical page (`page + .md`), keeping `Verified` and `Claimed` separate, with plain-English **Funnel States** (`Ingested`, `Retrieved / Zero-Click`, `Cited & Converting`, `Quiet`) instead of a noisy `%` when `n < 5`.
- **Model / Agent Consumers:**
  - **Be:** A *trusted, non-hallucinating advisor* to its human.
  - **Do:** Query one deterministic, `--budget`-capped endpoint and act on exact confidence bounds without guessing causality.
  - **Have:** Structured JSON with `verified_retrieval_reads`, `verified_training_reads`, `claimed_reads`, `cited_confirmed`, `cited_likely_max`, `twin_share`, and `{"untrusted": "..."}` path wrapping.
- **Owner (Mackenzie / MBSI):**
  - **Be:** The *category definer* of Agent-Native Analytics (selling ground-truth edge epistemology, not another dashboard).
  - **Do:** Turn every publisher's exported Markdown receipt into a zero-CAC distribution artifact no JS-only competitor can copy.
  - **Have:** A live feature that natively seeds the paid daily IP-range/citation feed (users immediately feel why fresh retrieval CIDR lists matter).
- **Builder / Maintainer:**
  - **Be:** A *zero-drift systems steward*.
  - **Do:** Compute canonical path rollup and causal day-window bounds in one pure domain module shared across API, CLI, and Dashboard.
  - **Have:** Deterministic fixtures and invariant tests (`verified != claimed`, `twin -> canonical`, `no_ratio_below_floor`) protecting the truth contract.

*Why couldn't the version below perceive this?* The standard professional treated "Read vs. Cited" as a two-column ratio (`clicks / reads`), missing that mixing training crawls into the denominator makes healthy sites look like a 0.2% failure — triggering the exact exploitation dread users were trying to escape.

### Move 37
Reframe "zero-click AI retrieval" from a failure metric into a **Two-Sided Citation Exchange Ledger** with **Conversion-Gap Diagnostics** built into page state:
- High `IP-Verified Live Retrieval` (e.g., 40 `Perplexity-User` / `ChatGPT-User` fetches) with low `Cited-Confirmed` clicks does not render a depressing red `2% CTR`. It signals **`High-Authority / Zero-Click Absorption`** — telling human and agent *"Answer engines trust this page enough to quote it, and it gives away the whole answer in plain text without an interactive tool, benchmark table, or next-step hook worth clicking through for."*
- High `Cited-Confirmed` clicks per retrieval read signals **`Click-Magnet Citation`** — revealing which structural pattern on the site pulls humans out of chat interfaces back to origin.
- Every exported receipt stamps the **IP-range verification vintage** (`ranges_verified_at: YYYY-MM-DD`, `CIDR_source_count`), turning data freshness into a visible status signal for sponsors *and* naturally creating pull for MBSI's paid daily IP feed with zero upsell banners.

*Why couldn't the version below perceive this?* The top-tier professional still treated the ledger as a *passive mirror*, missing that humans adapt to passive accuracy within a week — lasting utility comes from diagnosing *why* the answer engine kept or released the reader.

---

## Pass 2 — Implementation Architecture (Data Types, Interface, Error Handling, Guards)

### Problem Statement
How should I implement **AI Read-vs-Cited Per Page** (data types, interface, error handling, guards) across Kokumi's Rust Worker (`src/`), Rust CLI (`cli/`), and Dashboard (`dashboard/`)?

### Viewpoint/Role
Superintelligent Coding Agent

### Drunk & On Drugs
Add 14 `LEFT JOIN` subqueries inside `src/read/counts.rs` joining `hits` and `views` on `hits.path = views.path` (ignoring `.md` twins and blowing D1 row-read quotas), compute `cited_pct = (clicks as f64 / hits as f64) * 100.0` (emitting `NaN`/`Infinity` in JSON), hardcode `ua.contains("GPT")` in TypeScript inside `AgentPanel.tsx` so dashboard and CLI disagree, and dump raw unsanitized paths into agent stdout.

### A standard professional
1. Add `GET /api/v1/citations?days=14` in `src/read/citations.rs` querying `hits` and `visits` grouped by `path`.
2. Normalize `.md` paths (`strip_suffix(".md")`) and aggregate `verified_reads`, `claimed_reads`, `confirmed_citations`, and `direct_visits` per canonical path.
3. Add `kokumi citations` in `cli/` fetching `/api/v1/citations`, wrapping paths in `sanitize_untrusted`, and formatting JSON/Markdown.
4. Add a `CitationsTable` inside `dashboard/src/components/agent-panel.tsx`.

*Why couldn't the version below perceive this?* The drunk version ignored D1 read budgets, float `0/0` edge cases, twin canonicalization, and prompt-injection sanitization.

### A top tier professional
Design around **one pure hexagonal domain seam, zero schema migrations, and strict epistemic invariants** (`< 5,000` chars per product file):

1. **Zero-Migration D1 Query (`src/read/citations.rs`):**
   - `hits` already stores `(day, path, kind, audience, operator, product, n)` and `visits` stores `(day, path, ref, referrer_host, n)`.
   - Run **two bounded aggregate queries** (never a cross-table SQL `JOIN`):
     - Query A: `SELECT day, path, kind, audience, operator, product, SUM(n) AS n FROM hits WHERE day >= ?1 AND audience IN ('verified-agent','claimed-agent') GROUP BY day, path, kind, audience, operator, product`
     - Query B: `SELECT day, path, ref, referrer_host, SUM(n) AS n FROM visits WHERE day >= ?1 GROUP BY day, path, ref, referrer_host`
   - Join in Worker Rust RAM in $O(H + V)$ time for `GET /api/v1/citations?days=14&limit=50` (clamped `days: 1..=90`, `limit: 1..=200`).

2. **Core Discriminated Unions & Types (`src/types/citation.rs`, mirrored in `cli/src/domain/citations.rs`):**
   ```rust
   #[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
   #[serde(rename_all = "kebab-case")]
   pub enum BotIntent { Retrieval, Training, Unknown }

   #[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
   #[serde(rename_all = "kebab-case")]
   pub enum CitationState {
       CitedConverting, ZeroClickAbsorption, TrainingOnly,
       ClaimedOnly, ConfirmedNoEdgeRead, Quiet,
   }

   #[derive(Debug, Clone, Serialize, Deserialize)]
   #[serde(tag = "status", rename_all = "kebab-case")]
   pub enum RatioStatus {
       BelowFloor { min_retrieval: u64 },
       Computed { confirmed_per_100_retrieval: u32 },
   }

   #[derive(Debug, Clone, Serialize, Deserialize)]
   pub struct PageCitationRow {
       pub canonical_path: String,        // CLI wraps in TextValue::untrusted(...)
       pub verified_retrieval_page: u64,
       pub verified_retrieval_twin: u64,  // rolled up from <path>.md
       pub verified_training: u64,
       pub claimed_reads: u64,            // quarantined, excluded from ratios
       pub cited_confirmed: u64,          // AI engine referrer_host or ref_tag
       pub cited_likely_max: u64,         // causal day-ordered upper bound
       pub confirmed_engines: Vec<EngineCount>,
       pub state: CitationState,
       pub ratio: RatioStatus,
   }
   ```

3. **Canonical Path Normalization (`canonical_page_path(path, kind)`):**
   - Pure unit-tested function: `/index.md` -> `/`, `/blog/post/index.md` -> `/blog/post`, `/blog/post.md` -> `/blog/post`, `/llms.txt` stays `/llms.txt` (never folded into `/`), strip trailing `/` except root.

4. **Causal Time-Ordered `cited_likely_max` (Fixes Current `citations.rs` Bug):**
   - Current `min(window_reads, window_direct)` counts a Day 1 direct visit as caused by a Day 14 retrieval fetch.
   - Instead, bucket by `day`: on day $d$, a direct visit only matches unconsumed verified retrieval reads from day $d$ or $d-1$, explicitly labeled `cited_likely_max` (upper bound, never exact).

5. **CLI & Dashboard Interfaces:**
   - **CLI:** Extend `kokumi agents --cited --by-page` (alias `kokumi citations`) calling `/api/v1/citations`, wrapping every `canonical_path` in `sanitize_untrusted`, respecting `--budget` (`truncated: true` + `next`), and supporting `--format json|markdown`.
   - **Dashboard:** Add `dashboard/src/components/citation-ledger.tsx` inside `AgentPanel` (CSS Grid, `tabular-nums`, zero eyebrows, Markdown/JSON proof export) with graceful `404` notice for older Workers (`"Worker predates /api/v1/citations; redeploy Worker to enable."`).

6. **Error Handling & Guards:**
   - **Auth:** Requires `read` scope token (`401`/`403` via `src/auth.rs`).
   - **D1 Cost Guard:** Clamp `days <= 90`, `limit <= 200`; track D1 reads under `limits.rs` / `Exit 5`.
   - **Zero-Division / Low-Sample Guard:** `RatioStatus::BelowFloor { min_retrieval: 5 }` whenever `verified_retrieval < 5` (zero `NaN`/`Inf` or 1-hit `100%` noise).
   - **CORS-Only Guard:** If `verified_retrieval == 0` site-wide while `cited_confirmed > 0`, emit note explaining edge AI reads require Cloudflare proxy.
   - **Prompt-Injection Guard:** Every `canonical_path` wrapped via `sanitize_untrusted` in CLI output.

*Why couldn't the version below perceive this?* The standard professional joined across the whole window without causal day-ordering, exposed float percentages on tiny samples, blended `Retrieval` with `Training`, and omitted CORS-only and older-Worker guards.

### Move 37
Make `/api/v1/citations` **self-verifying and contract-stamped** via an **`AttributionLedgerMeta` provenance header** + filterable `CitationState`:
```rust
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AttributionLedgerMeta {
    pub ranges_vintage: String,     // deployed date from ranges/SOURCES.md
    pub edge_proxy_active: bool,    // auto-detects CORS-only mode
    pub twin_paths_folded: u64,     // .md twin rows rolled into canonical pages
    pub causal_lag_days: u8,        // 1 (day d and d-1 retrieval -> direct window)
    pub claimed_quarantined: u64,   // UA-only hits excluded from ratios
}
```
Make the Worker's `/api/v1/citations` the **single source of truth** (with `dashboard/fixtures/citations.json` verified by `cli-parity.test.ts`). Agents can query `kokumi citations --state zero-click-absorption` to pull only high-leverage pages where AI engines trust the content (`verified_retrieval >= 5`) yet humans aren't clicking through — turning analytics directly into an executable optimization queue while stamping `ranges_vintage` onto every sponsor export.

*Why couldn't the version below perceive this?* The top-tier professional still treated the API as a read-only reporting endpoint and left provenance implicit in docs, missing that first-class provenance + filterable `CitationState` lets agents query *directly for leverage* and makes every exported receipt self-auditing.
