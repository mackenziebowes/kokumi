# Fractal JTBD-Grid: Multi-Site Federation ("Many Sites, One Deploy / Board")

## The Feature as a Vehicle (Reality Boundary)

**Multi-Site Federation** lets builders, publishers, and small agencies inspect all of their websites from **one dashboard and one CLI sweep (`--all-sites`)**, while preserving Kokumi's locked isolation invariant: **1 Cloudflare Account / 1 Worker / 1 D1 database per site**, federated strictly at the read-token layer above collectors.

**Codebase reality boundary today:**
- **Shipped:** `cli/src/domain/config.rs` already stores multiple named sites in `CliConfig { default_site, sites: BTreeMap<String, SiteEntry> }` with `SecretToken` redaction, and `notes/kokumi-jbtd-grid.md` locks the constitution (`Keep 1 CF Account / 1 Worker / 1 D1 per site and federate read tokens above it`).
- **Missing:** CLI commands (`health`, `moved`, `agents`, `post`) only resolve one site per invocation (`resolve_site`), lacking `--all-sites` fan-out triage; `dashboard/server/config.ts` supports only a single `KOKUMI_ORIGIN` + `KOKUMI_READ_TOKEN` (`DashboardConfig`); `dashboard/` has no site switcher or fleet overview; `features-plug.ts` marks `multi-site` as `planned`.

---

## Behavioural Microeconomics (Glycogen, Cognition & Desire)

Swapping **money -> glycogen** and **consumption -> cognition & action**:
1. **Context-Switching Tax (O(N) Friction Collapse):** Running 2 sites (`mackenziebowes.com` + `webdesignvernon.com`) feels manageable; hitting 6–15 sites (indie portfolio or freelance agency) turns checking health/movers into 15 browser tabs, 15 terminal commands, and abandoned analytics.
2. **Quota & Offboarding Isolation Fear:** Merging 10 client websites into a single shared D1 database creates two nightmares: (a) one client getting HN-hugged exhausts the 100k free Worker/D1 quota for every *other* client on the server, and (b) when a client leaves, exporting/splitting their isolated history is painful. Federating *reads* above isolated collectors eliminates both fears while feeling like one unified board.
3. **Silent Failure Scaling:** Across 1 site, a broken beacon happens once a year; across 12 sites, a CMS update or expired token happens almost monthly. Fleet visibility must invert from browsing charts to **exception-first triage** (broken sites float to row 1 automatically).
4. **The Deep Secret of Desire (Adaptation):** Seeing all 10 sites cleanly in one dropdown relieves annoyance for a few days; quickly the agency owner adapts and wants **portfolio-wide anomaly triage** ("show me the 2 client sites needing attention right now, ignore the 8 quiet ones").

---

## 1a. User & Consumer JTBD-Grids (Humans & Models)

### Consumer 1: The Small-Business Web Builder ("Priya / webdesignvernon")
Manages 5–15 Cloudflare sites for local businesses (wedding photographer, bookkeeper, trades) on flat retainers.
- **Decision Makers / Rivals:** Clients expecting reliability; agencies charging high fees for unified reporting.
- **Status Artifact:** One "Agency Fleet Overview" board sorting broken scripts/quota alerts first, with one-click drill-down into any client's isolated board or `ClientReceipt`.
- **Desire Gap & Adaptation:** Wants all client sites visible without 15 dashboard deploys; adapts into wanting instant one-click switching between deep site view and client share-link minting.

1. **Current emotional state:** Scattered and worried something silently broke — maintains multiple client Workers (`$0` isolated accounts) yet has no unified cockpit to verify all beacons are alive at once.
2. **Attributed material conditions:** `dashboard/server/config.ts` hardcodes single `KOKUMI_ORIGIN` / `KOKUMI_READ_TOKEN`; CLI requires invoking `kokumi health --site ...` individually for every client domain.
3. **Target emotional state:** Calm fleet command — opens one local/self-hosted board (or runs one CLI sweep), confirms 14/15 sites are green in 3 seconds, and immediately spots the one site needing help.
4. **Attributed goal conditions:** Read-token federation (`KOKUMI_SITES_JSON` / `~/.config/kokumi/config.json`) powering a unified `Fleet Overview` + site switcher in `dashboard/` while keeping client data 100% isolated in separate Workers/D1s.

### Consumer 2: The Indie Portfolio Maker ("Elena / Multi-Site Founder")
Runs a personal blog, two micro-SaaS landing pages, a docs site, and internet-friend test sites (`Sphere`).
- **Peers / Rivals:** Makers running Plausible/Umami teams plans solely to put 4 side-project domains on one screen.
- **Status Artifact:** Single `Fleet Health & Movers` card ranking which of her 5 domains moved yesterday (`+2.4x` vs. quiet).
- **Desire Gap & Adaptation:** Wants zero friction switching between properties; next compares which project has highest AI-agent citation traction across her portfolio.

1. **Current emotional state:** Mildly exasperated — loves `$0` Cloudflare self-hosting on each project, hates running separate dashboard instances or re-configuring env vars to glance at her second or third site.
2. **Attributed material conditions:** Multi-site config exists in `cli/src/domain/config.rs` (`CliConfig.sites`), yet neither CLI commands nor `dashboard/` aggregate across configured entries.
3. **Target emotional state:** Effortless portfolio flow — spins up a new Worker for project #4, registers one read token, and immediately sees it beside projects #1–#3 on one unified board.
4. **Attributed goal conditions:** Shared site-registry support in both `kokumi ... --all-sites` and `dashboard/` (`SITES` config + bounded parallel fetch + isolated error cards).

### Consumer 3 (Model / Agent): The Autonomous Fleet Triage Agent ("Claude / Codex Operator")
Runs morning standups across all sites (`kokumi health --all-sites`, `kokumi moved --all-sites --since yesterday`).
- **Peers / Principal:** Human owner (who fires an agent that dumps 40k tokens of normal tables across 12 quiet sites or aborts the whole sweep because site #3 timed out).
- **Status Artifact:** Partial-success JSON fleet summary where `site-3` reports `AuthFailed` cleanly while `site-1..12` still return data within `--budget`.
- **Desire Gap & Adaptation:** Demands strict per-site fault isolation, zero cross-site token/data bleed, and exception-first sorting so quiet sites take ~1 line each.

1. **Current emotional / preference state:** Fault- and token-budget vigilant — refuses to let one dead client Worker crash the entire morning standup report or blow `--budget` repeating healthy boilerplate for 15 sites.
2. **Attributed material conditions:** `resolve_site` errors with `ConfigError::NoDefaultSite` whenever >1 site is configured without `--site`, and no federated multi-site fan-out exists in `cli/` or `dashboard/`.
3. **Target emotional / preference state:** High-leverage fleet orchestration — executes one `--all-sites --only-exceptions --budget 2k` sweep and gets prioritized outages + breakout movers across every configured domain cleanly wrapped per site.
4. **Attributed goal conditions:** Pure `SiteResult<T>` discriminated union (`Loaded | Degraded | AuthFailed | QuotaAlert | Unreachable`), bounded concurrent fan-out with strict per-site timeouts, and `SecretToken` zero-leak guarantee.

---

## 1b. Owner JTBD-Grid (Mackenzie / MBSI)

Mackenzie runs `mackenziebowes.com` + `webdesignvernon.com` today (target: `100` sites in 30 days) and explicitly planned **paid Agency Boards** (`notes/kokumi-monetization.html`: multi-client, white-label, share links, priced per client site).
- **Decision Makers / Rivals:** Competing against Plausible Business, Fathom Unlimited, and Umami Cloud on portfolio ergonomics.
- **Status Artifact:** Agencies deploying isolated MIT Workers per client and managing them through Kokumi's unified federated board (seeding future paid white-label multi-client boards).
- **Desire Gap & Adaptation:** Solving multi-site read federation proves Kokumi scales past hobby single-blog use without sacrificing its `$0` isolated-collector moat.

1. **Current emotional state:** Feeling the multi-site itch personally — even with 2 live sites (`mackenziebowes.com` + `webdesignvernon.com`), testing Sphere's sites next immediately makes single-site `dashboard/` configuration clumsy.
2. **Attributed material conditions:** CLI already stores `BTreeMap<String, SiteEntry>` while Dashboard lacks multi-site config/switcher, leaving `multi-site` sitting `planned` in `features-plug.ts`.
3. **Target emotional state:** Clean agency architecture — proving `1 Worker / 1 D1 per site + federated reads` works seamlessly at 2 sites, 10 sites, and 100 sites without monolith headaches.
4. **Attributed goal conditions:** Open-source federated board + CLI `--all-sites` cleanly shipped, establishing the exact multi-tenant read abstraction used by future paid agency boards.

---

## 1c. Builder & Maintainer JTBD-Grid (Coding Agent)

The agent building federated read adapters in `dashboard/server/`, CLI `--all-sites` fan-out in `cli/src/`, and fault-isolated UI switching.
- **Principal / Constraints:** `AGENTS.md` (`< 5,000` chars/file, hexagonal ports/adapters, explicit state machines, discriminated unions, CSS Grid, zero eyebrows), zero cross-client bleed.
- **Status Artifact:** Unit tests simulating 5 sites (1 healthy + spike, 1 broken beacon, 1 `401`, 1 `Exit 5` quota alert, 1 slow timeout) proving zero cascading crashes and exact exception-first sort order.
- **Desire Gap & Adaptation:** Must prevent in-memory state sharing bugs where selecting Site B momentarily flashes cached React state from Site A, and prevent outbound SSRF in `KOKUMI_SITES` configs.

1. **Current emotional / operational state:** Focused on fault isolation and security — fan-out across N remote origins multiplies failure modes (`401` on one client, timeout on another, SSRF/redirect loops, React stale state on switch).
2. **Attributed material conditions:** `dashboard/server/source.ts` assumes one `DashboardConfig` with a single `origin` + `token`, and React components aren't keyed by `siteId`.
3. **Target emotional / operational state:** Resilient fan-out architecture — explicit `SiteSnapshot` state machine per site, bounded timeouts (`AbortSignal`), strict origin validation, redacted tokens server-side (`never sent to client browser!`), and CSS Grid fleet cards.
4. **Attributed goal conditions:** Single-site backward compatibility preserved (1 configured site skips fleet selector friction seamlessly), zero token leakage to client JS bundle, and all files `< 5,000` chars.
