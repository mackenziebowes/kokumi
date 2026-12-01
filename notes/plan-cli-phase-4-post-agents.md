# Plan — CLI Phase 4: Post Scorecard & Agents

Target scope from [kokumi-cli-design.html](file:///home/mpb/dev/projects/kokumi/notes/kokumi-cli-design.html) §4, §11, §14 and [notes/post.md](file:///home/mpb/dev/projects/kokumi/notes/post.md):
- `kokumi post <slug>` with day 1, 7, and 30 checkpoints against the site's own median (`pending` when unreached, never `0`)
- New Worker route `GET /api/v1/posts` serving the `posts` table (`migrations/2026-11-30-posts.sql` / `schema.sql`)
- `kokumi agents --cited` showing verified/claimed agent reads (by page, `.md` twin, `llms.txt`) plus `cited-confirmed` and `cited-likely` visits

---

## 1. The Ladder Results

### Problem Statement
Ship `kokumi post <slug>` and `kokumi agents --cited` so writers and publishers can ask "did this post beat my usual?" and "which AI agents read me and sent people over?" with honest confidence bands and zero guesswork.

### Viewpoint/Role
Analytics Product & Rust CLI Engineer aligning the Worker D1 data model, dashboard post logic (`dashboard/src/lib/post.ts`), and CLI contracts.

### Drunk & On Drugs
Parse publish dates out of URL slugs (`/2026/11/my-post`), return `0` for day 30 on a post published yesterday so the agent tells the author "day 30 flopped with 0 views," and blend verified crawlers, spoofed `GPTBot` scrapers, and ChatGPT clicks into one "AI traffic" integer.

### A standard professional
Add `GET /api/v1/posts` returning rows from `posts`. In `kokumi post <slug>`, fetch `/api/v1/posts` + `/api/v1/counts?days=35`, match the slug, compute day 1 (`+0`), day 7 (`+6`), and day 30 (`+29`) against the site's daily median, returning `"pending"` if that day is in the future. In `kokumi agents --cited`, group `/api/v1/counts` `edge` rows by `operator` + `product` + `audience` + `kind` (`page` / `twin` / `llms.txt`), and count `beacon` rows from `chatgpt.com`/`perplexity.ai`/`claude.ai` as `cited-confirmed`.

*Why the rung below couldn't perceive this:* It didn't realize unreached future checkpoints are structurally different from zero-traffic checkpoints, and that spoofable user-agents can't share a column with IP-verified crawlers.

### A top tier professional
Converge the dashboard (`dashboard/src/lib/post.ts`), Worker (`src/types/post.rs`), and CLI (`cli/src/domain/`) onto **one exact ontology**:
1. **Explicit `Checkpoint` state machine (`kokumi post <slug>`):**
   - Preserve the 4-state discriminated union from `notes/post.md` & `dashboard/src/lib/post.ts`, adding `Pending` for unreached future days:
     - `Undated` (`published_at` missing/unparseable)
     - `Pending { day }` (`day > today` — never shown as `0`!)
     - `Outside { day }` (`day < counts.from` — outside fetched retention/query window)
     - `Counted { day, people, median, vs_median, delta_pct }` (computed over **completed** site days so a partial "today" never drags down the site median)
   - Also allow slug resolution flexibly: exact `/path`, prefix-normalized `my-post` matching `*/my-post`, or listing recent posts if no slug matches (`next: ["kokumi post <matched-slug>"]`).
   - Include internal/link clicks from `/api/v1/links` or `/api/v1/internal` when present so the post scorecard answers both *reach* (views vs median) and *pull-through* (did readers click onward).
2. **Honest two-tier AI citation model (`kokumi agents --cited`):**
   - Keep `verified-agent` (in `ranges/`) strictly separate from `claimed-agent` (UA only), and break reads down by `kind` (`page`, `twin`, `llms.txt`).
   - **`cited-confirmed`**: `beacon` / `visits` rows where `referrer_host` or `ref` tag (`utm_source`) matches a known AI answer-engine domain (`chatgpt.com`, `perplexity.ai`, `claude.ai`, `copilot.microsoft.com`, `gemini.google.com`, `you.com`, `phind.com`).
   - **`cited-likely`**: explicit cross-reference between `hits` (an answer/retrieval agent like `OAI-SearchBot`, `ChatGPT-User`, `Perplexity-User`, `Claude-SearchBot`, `Claude-User`, `Google-user-triggered` reading `path` on day `D`) and `beacon_by_day` (`direct` / empty-referrer human visits to the *same* `path` on day `D` or `D+1`, capped conservatively so it's never overstated and always labeled `ConfidenceBand::CitedLikely` with a plain-language `meaning`).

*Why the rung below couldn't perceive this:* It ignored `day < counts.from` ("outside window" vs "zero"), failed to exclude partial today from site medians, and missed `cited-likely` inference from retrieval-bot reads followed by direct visits.

### Move 37
Make `kokumi post` **trajectory-aware**: instead of only reporting static day 1/7/30 snapshots, compute a **velocity ratio** (e.g., first-48h share vs your site's historical decay curve across past posts) so on day 2 it can already tell an agent *"tracking 1.8× faster than your median post at hour 48; likely evergreen / slow-burn vs spike"*—using zero ML, just empirical quantiles over the site's own `posts` + `beacon_by_day` history. And for `agents --cited`, compute a per-page **crawl-to-human conversion ratio** (`cited-confirmed + cited-likely` per 100 verified agent fetches) so authors spot pages that AI reads heavily but never links/converts on.

*Why the rung below couldn't perceive this:* It evaluated each post at three fixed calendar offsets in isolation instead of comparing its early curve against the site's own historical shape.

---

## 2. Core Data Structures & State Machines (Design First)

### 2.1 Worker Read Route (`src/read/posts.rs`)

```rust
// GET /api/v1/posts (?label=post|product|offer, ?limit=200)
// Response JSON:
{
  "posts": [
    {
      "path": "/blog/why-umami",
      "title": "Why Umami...",
      "published_at": "2026-11-18T16:00:00Z",
      "label": "post"
    }
  ],
  "truncated": false
}
```
- Bounded to `LIMIT 500` with `truncated: rows.len() == 500` matching `views.rs` / `hits.rs`.
- Optional `?path=` filter for direct single-slug lookup (`kokumi post <slug>`).

### 2.2 CLI Post Scorecard Types (`cli/src/domain/post.rs`)

```rust
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "state", rename_all = "kebab-case")]
pub enum Checkpoint {
    Undated { name: &'static str },
    Pending { name: &'static str, day: String },
    Outside { name: &'static str, day: String },
    Counted {
        name: &'static str,
        day: String,
        people: u64,
        median: u64,
        change_pct: i64,
        band: ConfidenceBand, // LikelyPerson
    },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct PostScorecard {
    pub path: TextValue,       // Known (from site's own posts table)
    pub title: Option<TextValue>,
    pub label: Option<String>,
    pub published_at: Option<String>,
    pub site_daily_median: u64,
    pub checkpoints: Vec<Checkpoint>, // day1 (+0), day7 (+6), day30 (+29)
    pub meaning: String,
}
```

### 2.3 CLI Agents & Citations Types (`cli/src/domain/agents.rs`)

```rust
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct AgentBreakdown {
    pub operator: TextValue,
    pub product: TextValue,
    pub band: ConfidenceBand, // VerifiedAgent | ClaimedAgent
    pub pages: u64,
    pub twins: u64,
    pub llms_txt: u64,
    pub total: u64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct CitedSource {
    pub source: TextValue,
    pub band: ConfidenceBand, // CitedConfirmed | CitedLikely
    pub visits: u64,
    pub top_pages: Vec<TextValue>,
    pub meaning: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct AgentsReport {
    pub agents: Vec<AgentBreakdown>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub cited: Vec<CitedSource>,
    pub meaning: String,
}
```

---

## 3. Affected Files & 5,000-Char Split Boundaries

### Worker (`src/`)
- `src/read/posts.rs` (< 2,000 chars) — `SELECT path, title, published_at, label FROM posts ... ORDER BY COALESCE(published_at, '') DESC, path ASC LIMIT ?`
- `src/read.rs` — mount `"/api/v1/posts" => posts::report(&db, &q).await` and update 404 route list

### CLI (`cli/src/`)
- `cli/src/domain/api.rs` — add `PostsResponse`, `PostRow` (`path`, `title`, `published_at`, `label`), and `fetch_posts` on `ApiPort`
- `cli/src/domain/post.rs` (< 4,500 chars) — `Checkpoint`, `PostScorecard`, slug matching, day +0/+6/+29 checkpoint math, completed-day site median
- `cli/src/domain/agents.rs` (< 4,500 chars) — `AgentBreakdown`, `CitedSource`, `AgentsReport`, AI engine domain list, `cited-confirmed` + `cited-likely` derivation
- `cli/src/domain/time.rs` — add `add_days(yyyy_mm_dd, offset)` and `utc_day_to_epoch` helpers (< 4,000 chars total)
- `cli/src/domain/parse.rs` / `flags.rs` — add `Post { site, slug }` and `Agents { site, since, cited }`
- `cli/src/domain/command.rs` & `cli/src/domain/registry.rs` — wire `post` and `agents`, mark both `"live"` in `describe_payload()`
- `cli/src/ports/mod.rs` & `cli/src/adapters/http_curl.rs` — add `fetch_posts(site, path)`

### Propagation Checklist
- Keep `PostLabel` (`post`, `product`, `offer`) and checkpoint offsets (`0`, `6`, `29`) identical across `src/types/post.rs`, `dashboard/src/lib/post.ts`, and `cli/src/domain/post.rs`.
- Keep AI engine domain list (`chatgpt.com`, `perplexity.ai`, `claude.ai`, etc.) aligned between `cli/src/domain/sanitize.rs` (`KNOWN_REFERRERS`) and `cli/src/domain/agents.rs`.
- Ensure `kokumi post` fetches `days=365` (or min 35 days) when scoring `day30`, and marks unreached dates as `pending` rather than `0`.

---

## 4. Verification Plan
1. `cargo test` (root Worker crate) — tests for `src/read/posts.rs` query ordering and `PostRecord` schema alignment
2. `cargo test --manifest-path cli/Cargo.toml --offline`:
   - `post.rs`: `day1`/`day7`/`day30` across `Undated`, `Pending`, `Outside`, and `Counted`
   - `agents.rs`: `verified-agent` vs `claimed-agent` split, `page`/`twin`/`llms.txt` columns, `cited-confirmed` (e.g., `chatgpt.com` / `utm_source=chatgpt-com`) and `cited-likely` (retrieval bot read -> direct visit)
   - `http_curl_adapter.rs`: `fetch_posts` against `TcpListener`
3. `bun tools/file-size.ts` — 0 files over 5,000 characters
4. Live dogfood check against `mackenziebowes.com` (`kokumi post <recent-slug>` and `kokumi agents --cited`) matching dashboard fixture/live expectations.

---

## 5. Open Decisions Before Building Phase 4
1. **Timezone for day 1/7/30 checkpoints:** `dashboard/src/lib/post.ts` uses `America/Vancouver` (`vancouverDay`) while the Worker's `days.rs` uses UTC/site day—should `kokumi post` accept `--tz` (or site config timezone, defaulting to `America/Vancouver` or `UTC`)?
2. **`cited-likely` time window & minimum threshold:** Is same-day or `[D, D+1]` retrieval-bot-to-direct-human match with minimum `>= 2` visits the right heuristic, or should `cited-likely` require an exact `OAI-SearchBot`/`ChatGPT-User`/`Perplexity-User`/`Claude-User` class agent (not training bots like `GPTBot`)?
3. **Post slug ambiguity:** If `kokumi post foo` matches zero or multiple paths in `posts`, should it return an `unknown_post` error with matching candidates in `fix` / `next`, or fall back to matching `beacon_by_day` paths for non-labeled pages?
