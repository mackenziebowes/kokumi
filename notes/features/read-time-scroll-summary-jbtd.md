# Fractal JTBD-Grid: Read Time & Scroll Summary Route

## The Feature as a Vehicle (Reality Boundary)

**Read Time & Scroll Summary Route** turns Kokumi's already-collected per-view engagement signals (`visible_ms` and `deepest_scroll`) into an aggregated, outlier-safe, per-page summary API (`GET /api/v1/reading`), CLI query (`kokumi reading`), and Dashboard panel showing whether humans who loaded a page actually *stayed* and *read*.

**Codebase reality boundary today:**
- **Shipped:** `assets/visit.js` already tracks active tab visibility (`visibilitychange` accumulating `visibleMs`) and peak viewport scroll (`deepest` clamped `0..100`), posting `POST /api/engaged` via `navigator.sendBeacon` on `pagehide`. `schema.sql` `views` table already stores `visible_ms INTEGER NOT NULL DEFAULT 0` and `deepest_scroll INTEGER NOT NULL DEFAULT 0` with `views_day` index (`views(day)`), exposed only as raw unaggregated per-view rows in `/api/v1/views`.
- **Missing:** No aggregated per-page summary route in `src/read.rs`, no percentile/quantile math (median `p50` / upper-quartile `p75`), no separation of un-beaconed `0ms` views (`engaged_sample_rate`), no forgotten-tab ceiling cap (`max_visible_ms`), no `kokumi reading` CLI command, and no Dashboard engagement column or view (`features.ts` marks `reading` as `partial`).

---

## Behavioural Microeconomics (Glycogen, Cognition & Desire)

Swapping **money -> glycogen** and **consumption -> cognition & action**:
1. **Attention-Truth Loss Aversion:** Publishers know half of "clicks" bounce in 2 seconds while bots or background tabs linger for hours. Average time-on-page triggers instant skepticism because arithmetic means lie when one forgotten tab adds `18,000s`.
2. **Glycogen Cost of Raw Log Triage:** Forcing a human or coding agent to download 50,000 `/api/v1/views` rows just to check if readers finished a post wastes D1 row reads, burns context tokens, and pushes builders back to ignoring depth altogether.
3. **Diagnostic Ambiguity:** A pageview count alone cannot tell *nobody arrived* apart from *400 arrived and bounced at the intro paragraph*. Depth and dwell split distribution failure from writing/structure failure.
4. **The Deep Secret of Desire (Adaptation):** Seeing a clean "3m 12s median read, 78% scroll" feels validating for a day before adaptation resets expectations. The builder immediately wants to know *which paragraph or section loses people*, or *why* Post A converts traffic into deep reads while Post B skims and leaves.

---

## 1a. User & Consumer JTBD-Grids (Humans & Models)

### Consumer 1: The Long-Form Technical Writer ("Elena")
Publishes deep essays, guides, and teardowns where completion matters more than raw clickbait views.
- **Peers / Rivals:** Peers flexing viral HN spikes; rivals stuffing shallow listicles that farm clicks without depth.
- **Status Artifact:** A calm "p50 4m 10s · p75 78% scroll · 84% beaconed" badge proving readers actually digested the piece.
- **Desire Gap & Adaptation:** Expects high read-time numbers to prove her writing resonated; quickly realizes high scroll + short read time means scimmers hunting code blocks, not slow readers.

1. **Current emotional state:** Uncertain and guessing — sees 300 views on two posts and cannot tell whether readers finished the 2,500-word teardown or bounced after scrolling two screens.
2. **Attributed material conditions:** `assets/visit.js` already sends `visible_ms` and `deepest_scroll` to D1, yet `/api/v1/views` dumps raw rows capped at 50k/day and `features.ts` notes `"No per-page summary route yet"`, leaving `dashboard/` blind to read depth.
3. **Target emotional state:** Quiet creative confidence — knows which essays command genuine human focus without guessing from raw view counts or arithmetic averages.
4. **Attributed goal conditions:** A per-page reading summary (`p50`/`p75` active visible seconds, median/upper-quartile scroll depth, `engaged_sample_rate`, and outlier-capped medians) cleanly rendered in `dashboard/` alongside `PostTable`.

### Consumer 2: The Indie Landing-Page Optimizer ("Devon / Builder")
Ships SaaS landing pages, pricing pages, and onboarding docs; iterates on structure with a coding agent.
- **Peers / Decision Makers:** Co-founders or clients asking why signups lag despite decent top-of-funnel clicks.
- **Status Artifact:** A pre/post deploy comparison table showing a pricing-page rewrite lifted `p50` scroll from `34%` to `79%` and active dwell from `18s` to `54s`.
- **Desire Gap & Adaptation:** Wants scroll depth to confirm copy fixes worked; adapts and next demands read-depth segmented by landing referrer (`x.com` vs. `chatgpt.com`).

1. **Current emotional state:** Impatient and flying blind — ships structural edits to landing pages without knowing whether visitors abandon at the hero or stall above the pricing table.
2. **Attributed material conditions:** Google Analytics uses opaque "engagement rate" heuristics, while Kokumi collects exact active-tab `visible_ms` + `deepest_scroll` into `views` yet provides no summary route, CLI diff, or sample-coverage disclosure.
3. **Target emotional state:** Tight feedback-loop clarity — verifies in 10 seconds after a release whether visitors actually scroll down to the proof and CTA bands.
4. **Attributed goal conditions:** `kokumi reading --since 7d` and `GET /api/v1/reading` exposing per-page quantiles (`p25`/`p50`/`p75`), `bounce_under_5s_rate` / `deep_read_share`, and referrer cross-filtering without needing cookies.

### Consumer 3 (Model / Agent): The Autonomous Editorial & CRO Agent ("Claude / Codex Operator")
Queried inside the terminal to diagnose underperforming landing pages or recommend post revisions.
- **Peers / Principal:** Its human developer (who loses trust if the agent downloads megabytes of raw `views` rows, blows `--budget`, or treats `0ms` missing `pagehide` beacons as zero-second bounces).
- **Status Artifact:** A compact `--budget`-bounded JSON array of canonical pages ranked by sample-safe depth signals and honest sample coverage (`engaged_views / total_views`).
- **Desire Gap & Adaptation:** Prefers quantile distributions and coverage denominators over noisy averages so every suggested rewrite is grounded in reliable signal.

1. **Current emotional / preference state:** Budget-constrained and suspicious of raw telemetry traps — refuses to pull huge `/api/v1/views?day=...` dumps day-by-day just to compute medians client-side, and knows naive SQL `AVG(visible_ms)` is corrupted by `0ms` aborted beacons and 6-hour idle tabs.
2. **Attributed material conditions:** No `/api/v1/reading` route exists; raw `/api/v1/views` forces O(N) daily pagination, blows context limits, and exposes per-view rows unnecessarily.
3. **Target emotional / preference state:** Crisp diagnostic leverage — executes one fast CLI call and hands its human concrete page fixes ("`/pricing` has 142 views, `89%` sample coverage, median `41%` scroll — visitors drop before the FAQ/comparison block").
4. **Attributed goal conditions:** Bounded JSON endpoint with explicit `SampleCoverage` (`total_views`, `engaged_views`, `unreported_zero_pct`), `capped_max_ms`, quantile bands (`p50`, `p75`), `BelowFloor` guards, and `{"untrusted": "..."}` path wrapping.

---

## 1b. Owner JTBD-Grid (Mackenzie / MBSI)

Mackenzie ships Kokumi to prove agent-native edge analytics outperforms bloated `$19/mo` scripts on signal quality too.
- **Decision Makers / Peers / Rivals:** Competing against Plausible (only total bounce/duration, weak scroll), DataFast, and Umami; seeding future benchmarked briefings (`notes/kokumi-monetization.html` Section 3.3: "your post beat 80% of similar blogs").
- **Status Artifact:** `reading` flipped from `partial` to `live` in `site/src/content/features.ts`, closing a gap visible right on `/product` and `/features/reading`.
- **Desire Gap & Adaptation:** Completing `reading` removes an unfinished corner in the core analytics promise and supplies depth metrics (not just raw hits) for cross-site post scorecards.

1. **Current emotional state:** Mildly nagged by unfinished leverage — `visit.js` and `schema.sql` already pay 90% of the collection cost (`visible_ms`, `deepest_scroll`, `POST /api/engaged`), yet users cannot read the summary back.
2. **Attributed material conditions:** `/features/reading` publicly discloses `"Stored on raw view rows. No per-page summary route yet."` Data already sits idle in every user's D1 `views` table.
3. **Target emotional state:** Clean product integrity — zero dead telemetry in D1; every byte `visit.js` sends produces honest, queryable human insight across API, CLI, and Dashboard.
4. **Attributed goal conditions:** Zero-migration `GET /api/v1/reading` + `kokumi reading` + Dashboard integration shipped cleanly under MIT, upgrading Post Scorecard and future benchmarked briefings with real dwell/scroll truth.

---

## 1c. Builder & Maintainer JTBD-Grid (Coding Agent)

The agent implementing `src/read/reading.rs`, `cli/src/domain/reading.rs`, and `dashboard/` integration.
- **Principal / Constraints:** `AGENTS.md` (hexagonal purity, explicit state machines, discriminated unions, `< 5,000` chars per file, CSS Grid, zero eyebrows), D1 free-tier read quota (`limits.rs` / `Exit 5`).
- **Status Artifact:** Pure Rust quantile/outlier calculator tested against synthetic skewed distributions (`0ms` missing beacons, forgotten 8-hour tab, `n < 5` pages), passing `< 5,000` char checks.
- **Desire Gap & Adaptation:** Needs clean D1 range scanning (`views_day` index) and exact handling of `POST /api/engaged` semantics so mobile Safari `pagehide` misses don't skew metrics.

1. **Current emotional / operational state:** Cautious about D1 read-row explosion and statistical dishonesty — scanning unbounded `views` rows across 90 days can trip Cloudflare's 5M D1 reads/day free-plan fuse, while naive SQL `AVG()` produces garbage numbers.
2. **Attributed material conditions:** `views` holds one row per view (unlike daily-aggregated `visits`), `visible_ms = 0` mixes genuine `<1s` exits with dropped `sendBeacon` calls on mobile browsers, and `views_day` is the main index available without migrations.
3. **Target emotional / operational state:** Confident mathematical rigor — bounded single-pass scan over `day >= ?1` using `views_day`, explicit outlier winsorization (`min(visible_ms, 1_800_000)`), separate `zero_or_unbeaconed` rate vs. active `engaged` quantiles, all strictly `< 5,000` chars per module.
4. **Attributed goal conditions:** Self-contained domain calculator + `src/read/reading.rs` + `kokumi reading` + Dashboard summary view with full fixture parity and low-sample/quota guards.
