# The Ladder Results: Public Read-Only Share Links / Zero-Jargon Client Receipt

---

## Pass 1 — Key Vehicle Traits (Be, Do, Have)

### Problem Statement
Define the key vehicle traits that **Public Read-Only Share Links / Zero-Jargon Client Receipt** must signal (Be, Do, Have) for each player: the User/Consumer (humans and AI agents), the Owner (Mackenzie / MBSI), and the Builder/Maintainer (coding agents).

### Viewpoint/Role
Consumer Psychologist

### Drunk & On Drugs
Share `/dashboard?token=kkm_live_admin_secret` directly in the URL query string (leaking full tokens via `Referer` headers and browser history to every external outbound link!), expose raw `/api/v1/views` user paths and bot-vs-unconfirmed diagnostics (`Unconfirmed Browsers: 19,689!`) directly to a confused local wedding photographer, and allow search engines to index client share URLs (`Google indexing /s/vernon-photo`).

### A standard professional
Add a `share_links` table storing SHA-256 hashed opaque share tokens with `preset` (`public-board` vs. `client-receipt`), optional expiration (`expires_at`), and revocation; expose a restricted read-only summary API returning aggregate totals, pages, sources, and goals; add `kokumi share create|list|revoke` to CLI; and build a simplified `ShareView` page in `dashboard/`.
- **User (Be / Do / Have):** *Be* confident sharing progress; *Do* send one clean URL to clients or peers; *Have* revocable read-only links without leaking admin/read tokens.
- **Owner (Be / Do / Have):** *Be* useful to agencies and indie builders; *Do* mark `share-links` live; *Have* organic social proof and a clear agency wedge.
- **Builder (Be / Do / Have):** *Be* secure; *Do* isolate share endpoints from raw `/api/v1/*` routes; *Have* token expiry/revocation tests.

*Why couldn't the version below perceive this?* The drunk version exposed raw secrets in URLs, inflicted terrifying bot/jargon internals on non-technical clients, and allowed Google to index private client reports.

### A top tier professional
Understand that **two completely different humans open share links: (1) a skeptical technical peer/sponsor (`PublicBoard`), and (2) a time-poor local business owner (`ClientReceipt`)**. Blurring them fails both: the sponsor suspects hidden noise if confidence bands vanish, while the wedding photographer panics at `"SHA-256"` or `"Claimed-AI"`. Design around **Audience-Matched Epistemology + Cryptographic Minimalism**:
- **For Non-Technical Clients (Wedding Photographer / Local Shop):**
  - **Be:** A *reassured business owner* who understands how the website paid for itself in 10 seconds on a phone.
  - **Do:** Scan 3 numbers (`Real People Visited`, `Inquiries / Goals Reached`, `Where They Came From`) in plain human words with **zero dev jargon** (`D1`, `beacon`, `edge`, `SHA-256`, `unconfirmed-browser` strictly banned).
  - **Have:** Calm context (this period vs. typical period, optional agency note), zero cookie banners, and zero login prompts.
- **For Indie Publishers & Sponsors (`PublicBoard`):**
  - **Be:** A *transparent, verifiable peer*.
  - **Do:** Drop one live link into an X launch thread or sponsor deck proving human readers vs. `IP-Verified` AI retrieval without exposing visitor rows or operational alarms.
  - **Have:** Optional preset toggles (`show_ai_ledger`, `window_days_locked: 14 | 30`), `noindex` protection, and instant revocation.
- **For Model / Agent Consumers:**
  - **Be:** A *least-privilege compliance steward*.
  - **Do:** Generate, audit, and revoke share links with `--dry-run`, verify zero token escalation paths, and lint client receipts against banned jargon.
  - **Have:** Explicit `SharePreset` unions, opaque-token-only output (`show secret once` at mint time or hash-checked IDs), and clean revocation status.
- **For Owner (Mackenzie / MBSI) & Builder:**
  - **Be:** *Agency-ready without infrastructure sprawl*.
  - **Do:** Protect D1 free-tier quotas even if a public share link hits HN front page, keep MIT single-site clean, and preserve clear extension hooks for paid white-label agency branding later.
  - **Have:** Edge-cached share projections, separate `/api/share/v1/*` trust boundary, and invariant tests enforcing zero jargon + zero scope bleed.

*Why couldn't the version below perceive this?* The standard professional built one stripped-down "read-only dashboard" rather than splitting the epistemic contract between `ClientReceipt` (banned-jargon plain ROI for non-tech owners) and `PublicBoard` (verified-band telemetry for peers/sponsors), and overlooked viral share-link D1 load protection.

### Move 37
Make `ClientReceipt` **Self-Calibrating for Seasonality & Silence** so local businesses stop blaming the website during predictable seasonal troughs:
- A wedding photographer (`webdesignvernon`) does *not* get linear traffic like a tech blog — December looks "-60% vs. September," which makes a static "-60% red arrow" trigger client panic ("cancel the site!") even when December is healthy!
- Add an optional **Share Link Narrative Context (`headline_note` / `baseline_mode: rolling_14d | seasonal_quiet | milestone_count`)** attached cleanly at link creation (e.g. `"Tracking Inquiry Forms & Google Search"`): when `ClientReceipt` renders, instead of flashing alarming red percent drops on seasonal lows or tiny `n = 3` inquiries, it leads with **cumulative tangible milestones** (`"11 Wedding Inquiries Delivered · Top Page: /vernon-elopements · Best Channel: Google Search"`) plus an honest plain-English health reassurance (`"Tracking normal — script healthy"` without saying `"beacon"` or `"D1"`).
- Meanwhile, `PublicBoard` renders **read-only permalink snapshots with edge-cached `ETag` / `Cache-Control: public, max-age=120`**, turning a viral X share link into a zero-D1-cost badge of craft.

*Why couldn't the version below perceive this?* The top-tier professional still ported the operator dashboard's "rolling median delta" psychology verbatim into the client view, missing that seasonal local businesses experience rolling-delta framing as unearned failure signals when predictable off-seasons arrive.

---

## Pass 2 — Implementation Architecture (Data Types, Interface, Error Handling, Guards)

### Problem Statement
How should I implement **Public Read-Only Share Links / Zero-Jargon Client Receipt** (data types, interface, error handling, guards) across `schema.sql`, Rust Worker (`src/`), `cli/`, and `dashboard/`?

### Viewpoint/Role
Superintelligent Coding Agent

### Drunk & On Drugs
Pass `scope = "share"` inside existing `api_tokens` and try to remember `if !path.starts_with("/api/v1/views")` inside 12 separate handlers (forgetting `/api/v1/links` which exposes per-`view` visitor paths!), leak raw `token` strings in `GET /api/v1/shares` lists, hit D1 on every public browser refresh with zero edge caching, and allow `?days=365` in the public share query string so bots hammer D1!

### A standard professional
1. Add migration creating `share_links (share_id, token_hash, preset, label, window_days, created_at, expires_at, revoked_at)`.
2. Add authenticated management routes (`POST /api/v1/shares` requiring `Write`/`Admin` + idempotency key, `GET /api/v1/shares` requiring `Read`, `DELETE /api/v1/shares/:id`).
3. Add a separate public endpoint `GET /api/share/v1/summary` authenticating via `Authorization: Bearer <share_token>` (or `X-Kokumi-Share` header passed by `dashboard/` server so the opaque share slug lives cleanly in `/s/<slug>` without hitting D1 `views` or `api_tokens`).
4. Build `ClientReceipt` and `PublicBoard` renderers in `dashboard/` switched purely on `preset`, plus `kokumi share create|list|revoke` in `cli/`.

*Why couldn't the version below perceive this?* The drunk version used denylists on shared endpoints (one missed route leaks raw data), skipped D1 caching on public endpoints, and allowed unrestricted window parameters.

### A top tier professional
Build around **completely segregated route dispatch, server-enforced projection shapes, edge-cache D1 shielding, and compile/test-verified jargon bans** (`< 5,000` chars per file):

1. **Additive Migration (`migrations/2026-12-02-share-links.sql`):**
   ```sql
   CREATE TABLE IF NOT EXISTS share_links (
     share_id TEXT PRIMARY KEY,
     token_hash TEXT NOT NULL UNIQUE,    -- SHA-256 of opaque bearer secret; secret shown ONCE on create
     preset TEXT NOT NULL CHECK (preset IN ('client-receipt', 'public-board')),
     label TEXT NOT NULL DEFAULT '',
     window_days INTEGER NOT NULL DEFAULT 30 CHECK (window_days IN (7, 14, 30)),
     include_ai INTEGER NOT NULL DEFAULT 0 CHECK (include_ai IN (0, 1)),
     created_at INTEGER NOT NULL,
     expires_at INTEGER,
     revoked_at INTEGER
   );
   ```

2. **Isolated Capability & Projection Types (`src/auth/share.rs` & `src/types/share.rs`):**
   ```rust
   #[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
   #[serde(rename_all = "kebab-case")]
   pub enum SharePreset { ClientReceipt, PublicBoard }

   #[derive(Debug, Clone, PartialEq, Eq)]
   pub enum ShareAuthState {
       Valid { share_id: String, preset: SharePreset, window_days: u16, include_ai: bool },
       Missing, Unknown, Expired, Revoked, RateLimited,
   }

   #[derive(Debug, Clone, Serialize, Deserialize)]
   #[serde(tag = "preset", rename_all = "kebab-case")]
   pub enum ShareProjection {
       ClientReceipt {
           label: String, period_days: u16,
           visitors: u64, inquiries_total: u64,
           top_pages: Vec<ClientPageRow>,
           top_sources: Vec<ClientSourceRow>,
           goal_outcomes: Vec<ClientGoalRow>,
           tracking_healthy: bool,
       },
       PublicBoard {
           label: String, period_days: u16,
           humans: u64, verified_ai: Option<u64>,
           daily: Vec<DailyPoint>, top_pages: Vec<BoardPageRow>,
       },
   }
   ```

3. **Security, DoS & Vocabulary Guards:**
   - **Zero Scope Bleed (Allowlist Architecture):** `/api/share/v1/summary` has its *own* entry path in `src/lib.rs` (never passes through `src/read.rs`), reads `share_links` only, ignores client query overrides (`window_days` and `include_ai` are pinned server-side from `share_links`!), and returns ONLY `ShareProjection` — structurally impossible to access `views`, `privacy`, `hits`, or `audit_log`.
   - **Public DoS / D1 Shield:** Cache the projected JSON in Cloudflare's Worker `Cache` API keyed by `(share_id, window_days, current_5min_bucket)` (`Cache-Control: private, max-age=120`) + `limits.rs` soft check so viral share traffic cannot exhaust D1 free-tier reads!
   - **No Token-in-Referrer / Search Engines:** Dashboard server route `/s/<share_slug>` swaps the opaque share secret server-side (or `fetch`es via header without leaking into external outbound links) and sets `X-Robots-Tag: noindex, nofollow` + `Referrer-Policy: no-referrer`.
   - **Banned-Jargon Linter Test:** Unit test in `dashboard/` asserting rendered `ClientReceipt` HTML/text contains zero occurrences of `/\b(D1|beacon|edge|SHA-256|unconfirmed-browser|worker|CIDR|SQLite)\b/i`.
   - **CLI & Write Safety:** `kokumi share create --preset client-receipt --days 30` supports `--dry-run` + `--idempotency-key` (`TokenScope::Write`), prints warning `"Share secret shown once"`, and `kokumi share revoke <id>` takes effect immediately (invalidating the short Worker cache key too).

*Why couldn't the version below perceive this?* The standard professional let query params (`?days=`) and shared `/api/v1/*` handlers handle share requests, lacked Worker Cache API protection against viral share DoS, and relied on UI discipline instead of server-projected `ShareProjection` + banned-word tests.

### Move 37
Make **Zero-Jargon Enforcement + Client Privacy Audit** machine-verified at the serialization seam:
- Build `ShareProjection::ClientReceipt` so the Worker's **own Rust serializer strips technical fields at the edge before bytes ever leave Cloudflare** (`claimed-agent`, `unconfirmed-browser`, raw `ref_tag` internal syntax, D1 health warnings, raw paths with query strings), translating sources cleanly into human labels (`"Google Search"`, `"ChatGPT"`, `"Instagram"`, `"Direct / Bookmark"`).
- Give `kokumi share create` an interactive **1-command proof verification**: `--verify-copy` runs a dry projection against live site data and returns both the exact `ClientReceipt` preview AND a `jargon_audit: "pass"` receipt — so an agency builder (Mackenzie) or agent can send the link to a local wedding photographer knowing *nothing weird or alarming can ever slip onto the page*.

*Why couldn't the version below perceive this?* The top-tier professional still kept jargon filtering only in the frontend React layer, meaning anyone inspecting the JSON response (or an LLM reading the share endpoint) would still see leaked technical vocabulary that breaks the four-surface segregation rule in `kokumi-jbtd-grid.md`.
