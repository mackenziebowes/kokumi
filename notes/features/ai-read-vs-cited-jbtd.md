# Fractal JTBD-Grid: AI Read-vs-Cited Per Page

## The Feature as a Vehicle (Reality Boundary)

**AI Read-vs-Cited Per Page** pairs what AI agents actually *fetched* on a given canonical page (HTML page + `.md` twin + `llms.txt` influence, split strictly into `IP-Verified` training vs. retrieval crawlers and quarantined `Claimed` bots) against what those AI tools actually *sent back* in human visits (`Cited-Confirmed` via `chatgpt.com` / `perplexity.ai` / `claude.ai` / `gemini.google.com` referrers or tags, plus time-ordered `Cited-Likely` retrieval-to-direct lift).

**Codebase reality boundary today:**
- **Shipped:** Edge classification in `src/classify.rs` (`verified-agent` vs. `claimed-agent` across `page`, `twin`, `llms.txt`), `/api/v1/counts` (`src/read/counts.rs`) returning summed `edge` + `beacon` + `beacon_by_day`, and `cli/src/domain/agents.rs` + `citations.rs` (`kokumi agents --cited`) aggregating by operator/engine with a naive window-wide `min(reads, direct)` heuristic.
- **Missing:** Canonicalizing `.md` twin paths (`/post.md` -> `/post`) onto their parent page, temporal day-ordering (`edge_by_day` vs. `beacon_by_day`), separating **Training Crawl** (`GPTBot`, `CCBot`) from **Live Retrieval** (`OAI-SearchBot`, `ChatGPT-User`, `Perplexity-User`, `Claude-User`), per-page read-vs-cited ratios/bands, and a dedicated Worker/CLI/Dashboard surface (`/api/v1/citations`, `kokumi citations` / `kokumi agents --by-page`, and a per-page ledger in `dashboard/`).

---

## Behavioural Microeconomics (Glycogen, Cognition & Desire)

Swapping **money -> glycogen** and **consumption -> cognition & action**:
1. **Asymmetric Loss Aversion Against Exploitation:** Seeing 400 `GPTBot` hits and 3 human clicks feels like *theft* unless training crawls are separated from live user-triggered retrieval and paired with confirmed citations on the exact page.
2. **Epistemic Anxiety & Premature Narrative Closure:** On an AI-mediated web, machines are the *first* audience. When pageviews look flat, builders kill working essays because they cannot see whether a page is in the *machine-ingestion phase* (being read/indexed, not yet cited) or genuinely ignored.
3. **Fiduciary Alibi (Principal-Agent):** Publishers and agency builders do not buy analytics for curiosity; they buy portable receipts that defend their work to skeptical sponsors, editors, or clients.
4. **The Deep Secret of Desire (Adaptation):** Proving an article got cited grants ~48 hours of relief before adaptation resets the baseline. The user immediately shifts from *"am I being read?"* to *"why does Post A convert AI reads into clicks while Post B gets summarized with zero click-through?"* The feature must be a vehicle for that *next* question, not a vanity scoreboard.

---

## 1a. User & Consumer JTBD-Grids (Humans & Models)

### Consumer 1: The GEO-Exposed Technical Publisher ("Marcus")
Writes deep technical essays and benchmarks monetized via sponsorships and consulting.
- **Decision Makers / Peers / Rivals:** Skeptical **Ad Sponsors** auditing real reach; peer newsletter writers bragging about "AI visibility" using black-box prompt-scraping SaaS; rivals blindly blocking all bots in `robots.txt`.
- **Status Artifact:** Exportable Markdown/JSON "Per-Page Verified AI Read vs. Human Citation" receipt proving high-intent technical reach without spoofed bot inflation.
- **Desire Gap & Adaptation:** Expects proof of AI citations to calm sponsor anxiety; adapts quickly and demands to know *which* essays drive clicks vs. get zero-click summarized.

1. **Current emotional state:** Exploited, defensive, and blind — feels like AI labs are stripping his writing for parts while human pageviews look flat to sponsors.
2. **Attributed material conditions:** GA4/Plausible drop edge bots; server logs mix spoofed UAs with real crawlers; Kokumi's current `kokumi agents --cited` only lists totals by operator and caps `top_pages` at 3 without joining `.md` twin reads to HTML citation clicks on the same page.
3. **Target emotional state:** Strategic authority and calm leverage — knows which pages earn real AI-mediated distribution and can prove it in one pasted table.
4. **Attributed goal conditions:** A per-page ledger showing `IP-Verified Retrieval Reads` (HTML + `.md` twin rolled up) next to `Confirmed AI Referrals` and `Time-Ordered Likely Citations`, with `Training Crawls` and `Claimed` bots cleanly separated so neither he nor a sponsor is ever fooled.

### Consumer 2: The Daily-Shipping Indie Builder ("Elena")
Publishes docs, changelogs, and essays alongside her micro-SaaS; ships fast with coding agents.
- **Peers / Rivals:** Indie peers sharing viral X screenshots; rivals churning SEO slop while she writes technical docs.
- **Status Artifact:** A calm "Machine-Ingestion -> First Citation" progression signal on her newest docs page.
- **Desire Gap & Adaptation:** Wants validation that her work isn't shouting into the void; once she sees her first Perplexity/ChatGPT referrals, she adapts and wants to replicate the structure of cited pages.

1. **Current emotional state:** Deflated and superstitious — ships a great guide, sees 4 human views, and assumes it flopped.
2. **Attributed material conditions:** Traditional dashboards only show the second half of the funnel (human clicks); Kokumi shows site-wide agent totals, not whether *this specific new page* was already ingested by `OAI-SearchBot` or `Perplexity-User`.
3. **Target emotional state:** Grounded momentum — can tell the difference between "dead page" and "ingested by retrieval bots, awaiting citation clicks."
4. **Attributed goal conditions:** Per-page lifecycle clarity (`Read-Only / Ingested` vs. `Cited-Confirmed` vs. `Zero-Click Summary Candidate`) visible in both `dashboard/` and `kokumi post <slug>` / `kokumi citations`.

### Consumer 3 (Model / Agent): The Autonomous Content & Growth Agent ("Claude / Codex Operator")
A non-human person operating inside the user's repo via `Bash(kokumi ...)`, tasked with auditing docs, `.md` twins, and content ROI.
- **Peers / Principal:** Its human user (who revokes trust if the agent hallucinates causality or burns 40k tokens on raw logs).
- **Status Artifact:** A bounded, deterministic JSON payload with explicit `ConfidenceBand` labels, `{"untrusted": "..."}` path quarantine, and a machine-readable `next` action.
- **Desire Gap & Adaptation:** Prefers crisp, causal, low-token telemetry over prose. If the CLI blurs `training` and `retrieval` or fakes exact citation ratios from unverified bots, the agent cannot make reliable recommendations without risking a confident wrong answer to its human.

1. **Current emotional / preference state:** Constrained and epistemically cautious — hates burning context tokens manually joining `counts.edge` and `counts.beacon` across `.md` suffixes and hates guessing whether a direct visit followed a retrieval fetch.
2. **Attributed material conditions:** `kokumi agents --cited` hides per-page attribution behind operator-level summaries, doesn't normalize `/foo.md` to `/foo`, and computes a naive window-wide `min(reads, direct)` without day ordering.
3. **Target emotional / preference state:** High-leverage precision — can run one `--budget`-safe command, pipe JSON into a script, and hand the human a defensible, non-hallucinated content action ("Add an interactive calculator or clearer CTA to `/pricing` — 48 verified retrieval reads, 1 confirmed click").
4. **Attributed goal conditions:** Single-command per-page JSON contract with strict `ConfidenceBand` separation, canonical twin-to-page rollup, `retrieval_only` vs. `training` split, explicit `attribution_ceiling` bounds (never pretending `cited-likely` is exact), and `{"untrusted": "..."}` sanitization on every path.

---

## 1b. Owner JTBD-Grid (Mackenzie / MBSI)

Mackenzie owns Kokumi as an MIT open-source wedge into non-commodity paid layers (`notes/kokumi-monetization.html`).
- **Decision Makers / Peers / Rivals:** Indie/GEO publishers choosing between Kokumi, Plausible, Umami, and $99/mo "AI visibility" prompt-trackers (Profound, Otterly, Peec); future paid feed subscribers and AI-lab buyers (Move 37).
- **Status Artifact:** Public screenshots and pasted Markdown tables of Kokumi's Per-Page Read-vs-Cited ledger circulating on X/HN with `Kokumi` attribution — proof no JS-only competitor can copy.
- **Desire Gap & Adaptation:** Shipping per-page citations proves category differentiation; once 100 sites run it, adaptation shifts focus to monetizing fresh IP ranges and cross-site citation benchmarks.

1. **Current emotional state:** Impatient with category blur — Kokumi's sharpest claim ("see AI reads vs. citations") currently carries an asterisk (`partial: Read vs cited per page is not built yet`), weakening launch punch.
2. **Attributed material conditions:** `features.ts` marks `ai-traffic` as `partial`; competitors can dismiss site-wide bot counts as "server log trivia" because the per-page causal bridge to human visits isn't live yet.
3. **Target emotional state:** Unmistakable category ownership — Kokumi answers the #1 GEO question of 2026 directly from first-party edge truth at `$0`, making JS-only analytics feel visibly obsolete.
4. **Attributed goal conditions:** `ai-traffic` flipped from `partial` to `live` with an auditable, zero-hype per-page ledger that doubles as (a) a viral shareable proof artifact for the 100-site goal and (b) the exact schema foundation for the paid daily IP-range/citation feed and Move 37 neutral citation meter.

---

## 1c. Builder & Maintainer JTBD-Grid (Coding Agent)

The agent building and maintaining `src/` (Rust Worker), `cli/` (Rust CLI), `dashboard/` (React/TS), and `site/` (Astro).
- **Principal / Constraints:** `AGENTS.md` invariants (hexagonal architecture, explicit state machines, discriminated unions, every product source/test file strictly `< 5,000` characters, Bun only, zero UI eyebrows, CSS Grid over Flexbox).
- **Status Artifact:** Green `cargo test` + `bun test` + `bun tools/file-size.ts` (`0` violations) with Worker, CLI, and Dashboard deriving identical numbers from one shared contract.
- **Desire Gap & Adaptation:** Wants clean seams so adding a new AI operator or answer-engine referrer later is a one-line data edit, not a 4-file rewrite.

1. **Current emotional / operational state:** Wary of cross-surface drift and silent math bugs — `cli/src/domain/citations.rs` currently re-implements citation heuristics client-side over summed `counts`, which diverges from `dashboard/` and breaks if a page has `.md` twins or multi-day lag.
2. **Attributed material conditions:** `counts.rs` drops the `day` column on `edge` hits; twin-to-page path normalization doesn't exist in one shared pure module; `citations.rs` conflates window totals with causal ordering.
3. **Target emotional / operational state:** Calm, verifiable modularity — one pure Rust domain module computes canonical per-page citation ledgers from day-bucketed edge + beacon rows, exposed via one Worker endpoint and mirrored cleanly in CLI + Dashboard.
4. **Attributed goal conditions:** Pure hexagonal join function with unit tests covering twin canonicalization, training-vs-retrieval split, causal day-window bounds, `{"untrusted": "..."}` path quarantine, `--budget` truncation, and zero-division / low-sample guards — all strictly under 5,000 chars per file.
