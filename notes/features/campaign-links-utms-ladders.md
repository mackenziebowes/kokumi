# The Ladder Results: Campaign Links (/go/<channel>/<slug>) & Full UTMs

---

## Pass 1 — Key Vehicle Traits (Be, Do, Have)

### Problem Statement
Define the key vehicle traits that **Campaign Links (`/go/<channel>/<slug>`) & Full UTMs** must signal (Be, Do, Have) for each player: the User/Consumer (humans and AI agents), the Owner (Mackenzie / MBSI), and the Builder/Maintainer (coding agents).

### Viewpoint/Role
Consumer Psychologist

### Drunk & On Drugs
Turn the Worker into an unrestricted open-redirect shortener allowing anyone with a form or curl script to mint `/go/promo/x -> https://sketchy-phish.biz`, store raw unsanitized 2,000-char `?utm_term=` garbage verbatim in D1, slap a vanity "Attribution ROI +340%!" sticker on every campaign, and count headless link-preview bots (`Slackbot-LinkExpanding`, `Twitterbot`) alongside human clicks so every shared link looks like 15 instant clicks.

### A standard professional
Add `utm_medium`, `utm_campaign`, `utm_content`, and `utm_term` columns to `visits` and `/api/v1/campaigns`, add a `/go/<channel>/<slug>` Worker route backed by a `campaign_links` table, add `kokumi link add/list` to the CLI, and add a `Campaigns` filter view in the dashboard.
- **User (Be / Do / Have):** *Be* organized across marketing channels; *Do* tag links cleanly and see UTM breakdowns; *Have* branded short links and 5-field UTM tables.
- **Owner (Be / Do / Have):** *Be* on feature parity with Plausible/Bitly basics; *Do* mark `campaign-links` live; *Have* a fuller attribution story.
- **Builder (Be / Do / Have):** *Be* structured; *Do* add migration, redirect handler, and CLI flags; *Have* CRUD tests.

*Why couldn't the version below perceive this?* The drunk version ignored both link-preview bot inflation (which instantly makes Slack/X shares lie!) and open-redirect reputational ruin on the user's own domain.

### A top tier professional
Understand that **a short link on your own domain puts your domain's reputation on the line, and messaging apps pre-fetch every URL you paste**. If `Twitterbot`, `Slackbot-LinkExpanding`, or `WhatsApp` link previewers count as "clicks," the first person to drop `/go/slack/launch` sees 6 fake clicks before a single human opens it. Design the vehicle around **First-Party Sovereignty + Preview-Immune Truth**:
- **Human Users (Elena / Nadia / Priya):**
  - **Be:** A *disciplined operator* whose shared links look trustworthy on the origin domain and report true human intent.
  - **Do:** Mint `/go/<channel>/<slug>` links (and print/local QR targets) in seconds, share clean URLs without `?utm_` soup, and compare *Edge Redirect Clicks* against *JS-Verified Page Landings* without link-preview bot noise.
  - **Have:** Full 5-field UTMs cleanly grouped by `campaign -> medium -> source -> content`, explicit `edge_redirect_human` vs. `link_preview_bot` vs. `beacon_landed` columns, and zero SaaS shortener rent.
- **Model / Agent Consumers:**
  - **Be:** A *security-bounded distribution co-pilot*.
  - **Do:** Propose and verify campaign links via `--dry-run` + `--idempotency-key`, then query clean, normalized UTM tables without hitting prompt injection.
  - **Have:** Deterministic JSON separating preview crawlers from clicks, with every user-entered UTM dimension wrapped in `{"untrusted": "..."}` and canonical lowercase normalization (`Twitter` / `x.com` -> consistent channel keys).
- **Owner (Mackenzie / MBSI):**
  - **Be:** The *unifier of edge delivery and analytics truth*.
  - **Do:** Eliminate a separate `$24/mo` short-link subscription for agencies/indies and collect structured campaign taxonomy cleanly across sites.
  - **Have:** A live `campaign-links` feature supporting Vernon agency QR flyers, launch threads, and future recommendations telemetry.
- **Builder / Maintainer:**
  - **Be:** An *invariant-first security & quota guardian*.
  - **Do:** Reject open redirects at creation AND redirect time, isolate preview UAs cleanly, and protect D1 write quotas from arbitrary UTM cardinality spam.
  - **Have:** Pure destination validators, `LinkState` discriminated unions, and bounded D1 tables under `5,000` chars/file.

*Why couldn't the version below perceive this?* The standard professional treated `/go/` redirects as plain click counters, oblivious to messaging link-previewer inflation and UTM-cardinality/prompt-injection attacks from public query strings.

### Move 37
Turn `/go/<channel>/<slug>` into an **Observational Funnel Drop-off Sensor** with **Zero-UTM Leak Cleanliness**:
- Instead of redirecting `/go/x/essay` to `/posts/essay?utm_source=x&utm_medium=social&utm_campaign=essay` (leaving ugly UTM parameters in the user's address bar that get copy-pasted onto *other* channels later, cross-contaminating attribution!), the Worker **logs the canonical campaign attribution edge-side during the 302 redirect with a short opaque single-use redirect token or clean `Kokumi-Campaign` correlation — or strips dirty query noise cleanly — landing the human on a spotless `/posts/essay` URL** while joining exact edge clicks to beacon landings!
- Even better: comparing `edge_human_redirects` (before JS runs) vs. `beacon_landed_views` (after page loads) automatically exposes **Mobile Redirect Latency / Broken Landing Pages** (e.g., *"42 humans tapped `/go/ig/offer` in Instagram's in-app browser, only 19 completed page load — landing page blocked or too slow!"*). That transforms a "link shortener" into an ad-blocker & mobile-webview diagnostic radar nobody else gives away at `$0`.

*Why couldn't the version below perceive this?* The top-tier professional still blindly appended `?utm_*` onto redirect targets — poisoning downstream "Copy URL -> Paste in Discord" shares forever and missing the diagnostic power of contrasting pre-landing edge clicks against post-landing beacons.

---

## Pass 2 — Implementation Architecture (Data Types, Interface, Error Handling, Guards)

### Problem Statement
How should I implement **Campaign Links (`/go/<channel>/<slug>`) & Full UTMs** (data types, interface, error handling, guards) across `schema.sql`, Rust Worker (`src/`), `assets/visit.js`, `cli/`, and `dashboard/`?

### Viewpoint/Role
Superintelligent Coding Agent

### Drunk & On Drugs
Accept `target_url` directly from any query param `/go?to=https://...` (instant open redirect!), add `utm_source, utm_medium, utm_campaign, utm_content, utm_term` into the primary key of `visits` without truncation (so a fuzz script sending random 500-char `utm_term` values explodes D1 rows and storage), store plaintext URL parameters directly in CLI JSON without `sanitize_untrusted`, and match `/go/*` ahead of `ASSETS` so static site pages under `/go/` break.

### A standard professional
1. Add migration creating `campaign_links (channel, slug, target_path, utm_source, utm_medium, utm_campaign, utm_content, utm_term, active, created_at)` and `campaign_hits (day, link_key, utm_..., edge_clicks, beacon_visits)`.
2. Capture all 5 `utm_*` params in `assets/visit.js` (keeping `ref` backward-compatible), validate and store them in `src/write.rs`.
3. Handle `GET /go/:channel/:slug` in `src/lib.rs` -> validate target -> increment `campaign_hits` -> `302 Found` with `Location` and `Cache-Control: no-store`.
4. Add `POST /api/v1/campaigns` (write/admin scope + idempotency key) and `GET /api/v1/campaigns` (read scope) + `kokumi link` CLI subcommands + Dashboard view.

*Why couldn't the version below perceive this?* The drunk version created severe security (open redirect, injection) and D1 quota-exhaustion holes, and broke existing static assets.

### A top tier professional
Architect around **strict origin-bound redirects, bounded campaign cardinality, preview-bot isolation, and clean separation from `views`** (`< 5,000` chars per file):

1. **Additive Schema Migration (`migrations/2026-12-02-campaigns.sql`):**
   ```sql
   CREATE TABLE IF NOT EXISTS campaign_links (
     channel TEXT NOT NULL,
     slug TEXT NOT NULL,
     target_path TEXT NOT NULL,          -- relative path only OR validated ALLOWED_ORIGINS URL
     utm_source TEXT NOT NULL DEFAULT '',
     utm_medium TEXT NOT NULL DEFAULT '',
     utm_campaign TEXT NOT NULL DEFAULT '',
     utm_content TEXT NOT NULL DEFAULT '',
     utm_term TEXT NOT NULL DEFAULT '',
     status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
     created_at INTEGER NOT NULL,
     PRIMARY KEY (channel, slug)
   );
   CREATE TABLE IF NOT EXISTS campaign_hits (
     day TEXT NOT NULL,
     path TEXT NOT NULL,
     link_key TEXT NOT NULL DEFAULT '',  -- '<channel>/<slug>' or '' for organic UTMs
     utm_source TEXT NOT NULL DEFAULT '',
     utm_medium TEXT NOT NULL DEFAULT '',
     utm_campaign TEXT NOT NULL DEFAULT '',
     utm_content TEXT NOT NULL DEFAULT '',
     edge_clicks INTEGER NOT NULL DEFAULT 0,
     preview_bots INTEGER NOT NULL DEFAULT 0,
     beacon_visits INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (day, path, link_key, utm_source, utm_medium, utm_campaign, utm_content)
   );
   ```
   *Note:* Dropping `utm_term` from the `PRIMARY KEY` rollup (or normalizing/ignoring high-entropy `utm_term` unless matching a registered campaign) protects D1 storage from search/ad query spam while still parsing all 5 keys cleanly.

2. **Discriminated Unions & State Machine (`src/types/campaign.rs`):**
   ```rust
   #[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
   #[serde(tag = "status", rename_all = "kebab-case")]
   pub enum LinkStatus { Active, Archived }

   #[derive(Debug, Clone, PartialEq, Eq)]
   pub enum RedirectTarget {
       RelativePath(String),               // verified starts with '/', no "//", no scheme
       AllowlistedOriginUrl(String),       // host strictly in env.ALLOWED_ORIGINS
   }

   #[derive(Debug, Clone, Copy, PartialEq, Eq)]
   pub enum RedirectCaller { HumanClick, LinkPreviewBot, VerifiedCrawler }
   ```

3. **Security, Asset Collision & Quota Guards:**
   - **Zero Open Redirect (Dual Check):** Validate `channel`/`slug` (`[a-z0-9_-]{1,40}`) and `target_path` at both `POST /api/v1/campaigns` *and* redirect resolution. Reject `//evil.com`, `javascript:`, CRLF, or non-allowlisted hosts (`400 Bad Request`).
   - **Static Asset Precedence:** Check `ASSETS` / explicit registered D1 link before `404`; if `(channel, slug)` does not exist in `campaign_links`, return `404` or fall through to `ASSETS` — never break existing static pages.
   - **Preview-Bot Separation:** Classify `Twitterbot`, `Slackbot-LinkExpanding`, `Discordbot`, `LinkedInBot`, `WhatsApp`, `facebookexternalhit` into `RedirectCaller::LinkPreviewBot` -> increment `preview_bots`, never `edge_clicks`. Set `Cache-Control: no-store, private` and `X-Robots-Tag: noindex`.
   - **UTM Normalization & Quarantine:** Bound each field (`<= 40` chars, `[a-z0-9._-]`, lowercase). Wrap all UTM fields and `target_path` in `sanitize_untrusted` (`{"untrusted": "..."}`) in CLI responses.
   - **Write Safety & CLI:** `POST /api/v1/campaigns` requires `TokenScope::Write` (`403` handover friendly) + `idempotency_keys`; `kokumi link add|list|archive` supports `--dry-run` and `--idempotency-key`; Dashboard handles `404` on older Workers cleanly.

*Why couldn't the version below perceive this?* The standard professional exposed `utm_term` unbounded in the SQL primary key (D1 explosion risk), failed to separate `Slackbot`/`Twitterbot` link-previewers from human redirects, and didn't guard `ASSETS` collisions or open redirects at both write and read boundaries.

### Move 37
Implement **Privacy-Preserving Ephemeral Landing Correlation** without query-string pollution or cookies:
- When a human taps `/go/<channel>/<slug>`, redirect to `<target>?_kk=<ephemeral_daily_hmac>` OR clean `<target>` with edge-set `Referrer-Policy` + matching `day`/`path`/`(channel, slug)` lookup; even cleaner: append a tiny, meaningless short link key `?_k=<channel>/<slug>` **or** carry the attribution via a short-lived `HttpOnly; Max-Age=30; SameSite=Lax; Path=/` **flash handoff**? **NO — Kokumi invariants strictly forbid cookies!**
- Instead, keep Kokumi 100% cookie-free: redirect cleanly to `target_path` **with `#` or clean `?utm_source=...` ONLY if configured**, and by default match `(day, path)` + **same-minute/IP-hash RAM window or explicit clean `ref=<channel>-<slug>`** that `assets/visit.js` reads once on load and immediately scrubs from the visible URL bar with `history.replaceState`! That way:
  1. `0` cookies are ever set (`RAW_IP_OPT_IN=false` intact).
  2. Exact `edge_clicks` vs. `beacon_landed` conversion pairs link-tap to actual JS page execution (catching slow/blocked landings in in-app browsers).
  3. Because `visit.js` strips `_kk` / `ref` via `history.replaceState` after sending `/api/hit`, if the reader later copies the browser URL to paste in Discord, the tag never leaks across channels!

*Why couldn't the version below perceive this?* The top-tier professional assumed URL tagging meant either leaving dirty `?utm_*` parameters on the landing URL forever (causing copy-paste cross-channel contamination) or reaching for cookies (violating Kokumi's privacy contract), missing that `visit.js` + `history.replaceState` cleanly solves both without a single cookie.
