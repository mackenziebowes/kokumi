# Kokumi JBTD-Grid

## The Product as a Vehicle (Reality Boundary)

Kokumi is an open-source (MIT), self-hosted, agent-friendly analytics system running on your own Cloudflare Worker and D1 database at `$0` SaaS cost. It acts as a **cognition-and-alibi vehicle** replacing four flawed tools: **GA4** (heavy enterprise setup and GDPR liability), **Plausible / Umami** (human pageviews blind to edge AI bots plus SaaS rent), **Cloudflare Web Analytics** (free counts without post scorecards, beacon health, or agent workflows), and **raw server logs** (unverified noise).

Codebase reality boundary:
- **Shipped `[LIVE]`:** Zero-cookie, zero-raw-IP-by-default (`RAW_IP_OPT_IN=false`) edge classifier (`src/classify.rs`) separating IP-verified crawlers (`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Claude-User`) from UA-claimed bots (`ClaudeBot` publishes no IP ranges) and unconfirmed browsers; `.md`/`/llms.txt` request counting (`src/classify/kind.rs`; twin generation is done by sites like Kokumi's Astro build, not the Worker); `/visit.js` engagement beacons + unlinked `geo_hits`; scoped `/api/v1/*` routes (`privacy`, `health`, `posts`, `goals` definitions); and `cli/` (`15` registry commands) with `{"untrusted": "..."}` quarantine, `--budget` trims, `Exit 3/5` guards, and `403` `handover`.
- **Local Spike `[SPIKE]`:** `dashboard/` (`WhatMovedStrip`, Day 1/7/30 `PostTable`, `AgentPanel`) runs locally for one site; live deployment and `/api/v1/posts` fetch remain incomplete.
- **Missing Gaps `[GAP]`:** Goal-to-entry-path conversion joins, `/go/` Worker short links with secondary UTMs, automated digests, public read-only share tokens, multi-site federation, per-page read-vs-cited ratios, and removing legacy EU notes in `src/read/views.rs` plus nullable columns in `schema.sql`.

---

## Behavioural Microeconomics (Glycogen & Cognition Laws)

Swapping **money -> glycogen** and **consumption -> cognition & action** establishes five laws:

1. **Activation Tax & Agent Delegation:** At `$0` SaaS price, setup glycogen is 100% of the clearing price. Builders quit manual Wrangler/D1 tutorials unless coding agents absorb setup tax, and builders delegate `wrangler` only when `--dry-run`, `human: true` gates, and `403` `handover` make it safe.
2. **Noise-Debasement Law (`10x` Browser Inflation):** Live Kokumi numbers (`notes/kokumi-jtbd.html`) show `unconfirmed-browser` requests (`19,689`, polluted by `.md` scrapers) running ~10x `visit.js` readers (`2,062`). Mixing unverified noise into primary "people" counts breeds instant distrust.
3. **Completed-Day & Zero-Attention Equilibrium:** Daily dashboard checking decays once metrics stabilize. Utility peaks on **completed-day deltas vs rolling median** (never partial today) and **exception wakeups** (beacon outages like Nov 25, breakout posts, `Exit 5` quota limits).
4. **Asymmetric `$0` Loss Aversion:** Self-hosters fear *surprise cloud bills* (`Exit 5`), *silent script failures*, and *privacy/injection exposure* far more than lacking extra charts.
5. **Fiduciary Alibi & Status Mint (Principal-Agent):** Users adopt Kokumi when it produces **portable proof artifacts** defending their competence to sponsors, clients, legal counsel, growth teams, or peer feeds.

---

## Design & Surface Trade-Off Constitution

- **Epistemic Truth Contract:** Primary totals display `Beacon-Human` and `IP-Verified-AI` only; `Claimed-AI` (`ClaudeBot`) and `Unconfirmed-Browser` stay quarantined in secondary diagnostics.
- **Completed Days First:** Exclude partial current days from baseline medians; alert only past meaningful noise floors (`|delta| >= 20%`, `n >= 5`).
- **Four-Surface Segregation:**
  - *Edge Worker (`src/`):* Privacy invariants, `Exit 5` quota fuse, Bearer scopes.
  - *Rust CLI (`kokumi`):* Agent JSON contracts, cron `moved` diffs, `privacy --table` audits.
  - *Operator Board (`dashboard/`):* 30-second "What Moved + Post Scorecard" first; AI verification in its own tab.
  - *Client Share Receipt (`[GAP]`):* Zero-jargon lead and source summary (bans `D1`, `beacon`, `edge`, `SHA-256`, `unconfirmed-browser`).
- **Two Collection Tiers:** *Cloudflare-Proxied* = full edge AI verification + `.md` + beacons; *External CMS (`visit.js` CORS)* = human engagement, referrers, and goals only.
- **Agency Isolation + Federated Reads:** Keep `1 CF Account / 1 Worker / 1 D1` per site (isolating `$0` quotas, compliance, and client offboarding) and federate read tokens above it (`[GAP]`).

---

## Synthetic Personas & 4-Item Grids

### Persona 1: The Daily-Shipping Indie Builder ("Elena")
Ships essays and micro-products almost daily; promotes via X and Hacker News.
- **Peers / Rivals:** Indie peers comparing traffic screenshots; rivals buying hype videos while she compounds writing.
- **Status Artifact & Trigger:** Basalt "2.1x median" card proving organic momentum at `$0` rent. *Trigger:* X clicks disappearing into `direct` or cancelling an unused `$19/mo` SaaS tab.
- **Desire Gap & Adaptation:** Expects beating her median to grant lasting calm; adapts in a week and hunts *which channel* drove the spike.

1. **Current emotional state:** Deflated and superstitious, unsure what writing lands.
2. **Attributed material conditions:** GA4 wastes hours; SaaS tabs get ignored; X merges into `direct`/`t.co`; Kokumi tracks `?ref=`/`utm_source` (`[LIVE]`), but drops secondary UTMs, lacks `/go/` links (`[GAP]`), and keeps `PostTable` unshipped (`[SPIKE]`).
3. **Target emotional state:** Calm momentum: glance once, see what compounded, return to building.
4. **Attributed goal conditions:** Completed-day "What Moved" + Day 1/7/30 scorecards (`[LIVE: CLI]`, `[SPIKE: UI]`), domain `/go/<channel>/<slug>` short links with full UTMs (`[GAP]`), and exception-only digests (`[GAP]`).

### Persona 2: The GEO-Exposed Independent Publisher ("Marcus")
Runs a technical publication cited by ChatGPT, Perplexity, and Claude while human clicks feel flat.
- **Decision Makers / Rivals:** Skeptical **Ad Sponsors** auditing traffic quality; peers comparing AI citations; rivals blocking bots blindly.
- **Status Artifact & Trigger:** Sponsor-ready "Verified AI vs Human Referral" table. *Trigger:* a sponsor questioning stalled clicks or seeing 25% spoofed `GPTBot` hits in raw logs.
- **Desire Gap & Adaptation:** Expects bot visibility to bring relief; high AI reads vs modest click-throughs amplify exploitation worry unless tied to citation proof.

1. **Current emotional state:** Exploited and defensive toward scrapers and skeptical sponsors.
2. **Attributed material conditions:** JS scripts drop crawlers (`isbot`); logs mix fake bots; Kokumi's `unconfirmed-browser` runs 10x unless quarantined, `ClaudeBot` stays `Claimed` (no Anthropic IPs `[LIVE]`), and per-article read-vs-cited ratio is missing (`[GAP]`).
3. **Target emotional state:** Strategic authority: proving topic citations and real human visits.
4. **Attributed goal conditions:** Verified-vs-claimed bot ledger (`[LIVE: Edge/CLI]`, `[SPIKE: UI]`), quarantined unconfirmed traffic (`[LIVE]`), `.md` counts (`[LIVE]`), and per-article citation-to-click ratios (`[GAP]`).

### Persona 3: The Agent-First Developer / AI Operator ("Devon")
Delegates deploys, health checks, and telemetry standups to terminal coding agents (Claude Code / Codex / OpenClaw).
- **Peers / Rivals:** Engineering peers bragging about autonomous cron loops; internal fear of prompt injection or leaked credentials.
- **Status Artifact & Trigger:** Deterministic `exit 0` JSON contract plus `403` `handover` proof in runbooks. *Trigger:* agents burning tokens on HTML dashboards or failing silently on broken beacons.
- **Desire Gap & Adaptation:** Expects strict schemas to remove supervision; shifts worry to silent CF quota or schema drift.

1. **Current emotional state:** Impatient and distrustful of mouse GUIs or shared admin keys.
2. **Attributed material conditions:** Analytics tools lack skills, leak visitor referrers into prompts, and blur key scopes. Kokumi ships `15` CLI commands (`[LIVE]`), `{"untrusted": "..."}` wrapping (`[LIVE]`), `Exit 3/5` checks (`[LIVE]`), and `403` `handover` (`[LIVE]`), though `health` requires polling (`[GAP]`).
3. **Target emotional state:** High-leverage confidence: hand an agent a tight contract and trust the blast radius.
4. **Attributed goal conditions:** Self-describing skills (`[LIVE]`), token-capped `moved --budget` JSON (`[LIVE]`), `403` write-key revocation (`[LIVE]`), and loud outage/quota checks (`[LIVE: CLI]`, `[GAP: push]`).

### Persona 4: The Small-Business Web Builder & Client ("Priya" & Bookkeeper)
Maintains 5-15 Cloudflare sites for local service businesses on flat retainers.
- **Decision Makers / Rivals:** **Business Owners** asking if the website produces leads; agencies charging `$2k/mo` for vanity PDFs.
- **Status Artifact & Trigger:** Zero-jargon monthly link ("14 inquiries, 6 from Google"). *Trigger:* catching a dead script late (Nov 25) or a client refusing another SaaS fee.
- **Desire Gap & Adaptation:** Expects one green chart to settle ROI; next quarter clients ask *why inquiries fell vs May*, requiring source attribution.

1. **Current emotional state:** Weary and defensive (Priya); skeptical the site works (Client).
2. **Attributed material conditions:** Clients ignore logins; forms omit source; external `visit.js` CORS sites miss edge bots. Kokumi gives `$0` Workers and `goals` definitions (`[LIVE]`), lacking conversion joins, multi-site federation, and share links (`[GAP]`).
3. **Target emotional state:** Effortless credibility (Priya) and quiet ROI proof (Client).
4. **Attributed goal conditions:** Per-client `$0` Worker isolation federated into one dashboard (`[GAP]`), goal conversions joined to landing path + source (`[GAP]`), beacon-outage alarms (`[LIVE: CLI]`), and share links (`[GAP]`).

### Persona 5: The Privacy-Accountable Engineering Lead ("Nadia")
Owns GDPR/ePrivacy audits at a 12-person B2B SaaS leaving GA4.
- **Decision Makers / Rivals:** **Legal Counsel** banning cookies and US transfers vs **Growth Lead** threatening to veto tools without campaign attribution.
- **Status Artifact & Trigger:** Code-auditable `schema.sql` + `kokumi privacy --table` diff for Legal/security review. *Trigger:* vendor questionnaires flagging GA4 or consent friction hurting signups.
- **Desire Gap & Adaptation:** Expects zero-cookie compliance to finish migration; Growth immediately demands UTM/goal parity.

1. **Current emotional state:** Guarded and cross-pressured: trusts schemas over vendor slogans while fearing a Growth veto.
2. **Attributed material conditions:** Legal bans GA4 PII while Growth demands attribution. Kokumi enforces `RAW_IP_OPT_IN=false`, 24-hex daily UTC `SHA-256` keys (`src/privacy.rs`), and unlinked `geo_hits` (`[LIVE]`), yet `/api/v1/privacy` requires a read token (`src/read.rs`), legacy EU text/columns linger (`views.rs`, `schema.sql`, `[GAP: cleanup]`), and Growth lacks joined goal/UTM attribution (`[GAP]`).
3. **Target emotional state:** Audit-ready calm for Legal alongside real campaign visibility for Growth.
4. **Attributed goal conditions:** Cleaned `views` schema/notes matching `decisions.md` (`[GAP: cleanup]`), `kokumi privacy --table` CI ledger (`[LIVE]`), own-account CF isolation (`[LIVE]`), and cookie-free UTM + conversion attribution (`[GAP]`).
