# The Ladder Results: Multi-Site Federation ("Many Sites, One Deploy / Board")

---

## Pass 1 — Key Vehicle Traits (Be, Do, Have)

### Problem Statement
Define the key vehicle traits that **Multi-Site Federation** must signal (Be, Do, Have) for each player: the User/Consumer (humans and AI agents), the Owner (Mackenzie / MBSI), and the Builder/Maintainer (coding agents).

### Viewpoint/Role
Consumer Psychologist

### Drunk & On Drugs
Tell agencies to delete all per-client Cloudflare isolation and dump 25 clients into one shared multi-tenant D1 table (`WHERE site_id = ?`) using one shared global `READ_TOKEN` — so one viral local news post melts every client's free-tier quota at once, offboarding a client requires writing custom SQL export scripts, and any token leak compromises every client simultaneously! Send all N client `read_token`s to browser React state so `fetch()` runs client-side.

### A standard professional
Keep `1 Worker / 1 D1 per site` isolated collectors; extend `dashboard/server/config.ts` to read a list of `{ id, label, origin, token }` entries (keeping tokens server-side!), add a site selector dropdown plus an overview table in `dashboard/`, and add `--all-sites` support to `kokumi health` and `kokumi moved` iterating `CliConfig.sites`.
- **User (Be / Do / Have):** *Be* organized across multiple sites; *Do* switch boards in one place and run one CLI check; *Have* a unified multi-site board without migrating collectors.
- **Owner (Be / Do / Have):** *Be* credible for freelancers and portfolio devs; *Do* mark `multi-site` live; *Have* the read-layer foundation for agency boards.
- **Builder (Be / Do / Have):** *Be* careful with secrets; *Do* loop over configured sites cleanly; *Have* isolated error states per site.

*Why couldn't the version below perceive this?* The drunk version broke Kokumi's `$0` isolated-quota and client-offboarding moat AND leaked client bearer tokens directly into browser memory.

### A top tier professional
Recognize the **Two Psychological Truths of Multi-Site Operators**: (1) **A 1-site user must feel zero extra chrome**, and (2) **A 10-site operator suffers triage fatigue if shown 10 equal cards** — they want exceptions (`Broken Beacon`, `Quota Alert`, `Expired Token`, `Breakout +2x`) dragged to the top automatically while quiet healthy sites stay compact.
- **Human Users (Priya / Elena):**
  - **Be:** A *calm portfolio conductor* who owns an entire fleet without server sprawl or quota bleed.
  - **Do:** Glance at one **Fleet Triage Strip** (red/vermilion exceptions first, quiet movers next), then click straight into any site's full isolated board in `< 1s` without re-authenticating or risking client data bleed.
  - **Have:** Isolated per-client Cloudflare accounts (`$0` quotas intact, effortless client handover if leaving), unified in one server-authenticated cockpit (`0` tokens in browser JS) that gracefully hides fleet chrome when only 1 site is configured.
- **Model / Agent Consumers:**
  - **Be:** A *token-frugal SRE and portfolio strategist*.
  - **Do:** Run `kokumi health --all-sites` / `kokumi moved --all-sites --only-exceptions --budget 2k` and receive crisp per-site status enums without crashing on partial failures.
  - **Have:** Deterministic `SiteHealthEnvelope` discriminated unions, exception-first ordering, and explicit `partial_failure` reporting if 1 of 12 Workers is unreachable.
- **Owner (Mackenzie / MBSI):**
  - **Be:** The *architect of zero-sprawl agency sovereignty*.
  - **Do:** Differentiate Kokumi from single-DB clones by turning isolated Workers + federated reads into both a privacy selling point and the exact technical base for paid white-label agency boards.
  - **Have:** First-class support for 2 sites today (`mackenziebowes.com`, `webdesignvernon.com`) -> 10+ sites cleanly without architectural rewrites.
- **Builder / Maintainer:**
  - **Be:** A *fault-isolation and secret-boundary guard*.
  - **Do:** Isolate async timeouts/auth errors per site, sanitize all origin URLs, key React state strictly on `siteId`, and reuse existing `CliConfig` schema cleanly.
  - **Have:** Explicit `SiteLoadState` unions, bounded concurrency fan-out, and zero-leak tests (`dashboard/` never serializes tokens to client HTML).

*Why couldn't the version below perceive this?* The standard professional rendered a flat dropdown + equal site grid (failing at 10+ sites where users need exception-first triage), didn't specify zero-chrome collapse for single-site installs, and left cross-site browser cache/React-state bleeding unguarded.

### Move 37
Make **Kokumi's Own CLI Config (`~/.config/kokumi/config.json`) the Single Shared Federation Manifest** (plus optional `KOKUMI_SITES_JSON` for Worker deployment of `dashboard/`), and turn the Fleet View into a **Zero-Setup Health Canary & Agency Onboarding Radar**:
- Because `cli/` ALREADY uses `CliConfig { default_site, sites: BTreeMap<String, SiteEntry> }`, running `kokumi dashboard` locally automatically reads **every site your coding agent already onboarded**, displaying an immediate **Fleet Triage Matrix** sorted strictly by **`Severity -> Movement -> Name`** (`AuthFailed / CanaryBroken -> Quota > 80% -> |Moved| >= 20% -> Quiet Healthy`), with one-click **`Copy Agent Fix Prompt`** right beside any broken site!
- Even better: highlight **Agent-Installed vs. Stale Onboarding State** (e.g. `"client-bakery still has temporary write_token in local config — run kokumi handover --site client-bakery"`), closing the least-privilege loop across an entire agency fleet automatically!

*Why couldn't the version below perceive this?* The top-tier professional still treated Dashboard multi-site config and CLI `CliConfig` as two separate lists to maintain by hand, missing both zero-config local discovery from `config.json` and cross-fleet write-token hygiene (`handover` checks across all client sites).

---

## Pass 2 — Implementation Architecture (Data Types, Interface, Error Handling, Guards)

### Problem Statement
How should I implement **Multi-Site Federation** (data types, interface, error handling, guards) across `cli/src/`, `dashboard/server/`, and `dashboard/src/` while preserving `1 Worker / 1 D1 per site`?

### Viewpoint/Role
Superintelligent Coding Agent

### Drunk & On Drugs
Run `Promise.all(sites.map(fetchSite))` without timeouts or `allSettled` (one offline client DNS error returns HTTP `500` for the entire agency board!), embed `{ url, token }` inside client-side `<script>` JSON for Vite/React to fetch directly from browser CORS, allow arbitrary `site` query parameters (`?origin=http://169.254.169.254`) in server routes (instant SSRF!), and hardcode sequential CLI loops taking 30 seconds across 10 sites.

### A standard professional
1. **Dashboard Server (`dashboard/server/config.ts` & `federation.ts`):**
   - Support optional `KOKUMI_SITES_JSON` (or fallback single `KOKUMI_ORIGIN` + `KOKUMI_READ_TOKEN`, plus local `config.json` discovery in dev CLI mode).
   - Fetch sites concurrently with `Promise.allSettled` + per-site `AbortSignal.timeout(4000)`, keeping all tokens strictly server-side (`SiteView` DTO strips `token`).
   - Add `?site=<id>` routing + `/fleet` (or default Fleet header strip when `sites.length > 1`) in `dashboard/`.
2. **CLI (`cli/`):**
   - Add `--all-sites` flag to `kokumi health` and `kokumi moved` (plus `kokumi sites list`), executing bounded parallel requests (`std::thread::scope` / `http_curl` pool of 4–6) across `CliConfig.sites` and wrapping every site result in a tagged status envelope.

*Why couldn't the version below perceive this?* The drunk version created fatal blast-radius coupling (`Promise.all` crash on 1 bad site), severe SSRF/token-leak vulnerabilities, and unbounded latency.

### A top tier professional
Design around **bounded fault-isolated fan-out, strict SSRF/secret boundaries, single-site zero-overhead parity, and `< 5,000` char hexagonal modules**:

1. **Federated Config Union (`dashboard/server/config.ts`):**
   ```ts
   export type SiteEntryConfig = {
     id: string          // [a-z0-9_-]{1,32}
     label: string
     origin: string      // validated https:// (or http://localhost in dev only)
     token: string       // redacted in all logs/client props; never leaves server
     timeZone: string
   }

   export type FleetConfig =
     | { mode: "fixture"; defaultSite: SiteEntryConfig }
     | { mode: "single"; site: SiteEntryConfig }
     | { mode: "federated"; sites: SiteEntryConfig[]; defaultId: string }
   ```

2. **Fault-Isolated Per-Site State Machine (`dashboard/server/federate.ts` & `cli/src/domain/fleet.rs`):**
   ```ts
   export type SiteLoadState =
     | { status: "loaded"; health: HealthReport; topMover?: MoverSummary; fetchedMs: number }
     | { status: "quota-alert"; health: HealthReport; warning: string }
     | { status: "degraded"; reason: string; brokenCanary: boolean }
     | { status: "auth-failed"; httpStatus: 401 | 403; hint: string }
     | { status: "unreachable"; error: string }
   ```
   - **Priority Rank Sort:** `auth-failed / degraded (brokenCanary) -> quota-alert -> unreachable -> loaded (sorted by |max_delta| desc)`.
   - Zero exceptions leak: `Promise.allSettled` guarantees if Site 3 returns `502` or times out at `4,000ms`, the remaining 11 sites still render cleanly.

3. **Security, React State & CLI Guards:**
   - **Zero Token Leakage Guard:** Server strips `token` before constructing `DashboardPageData`; automated test verifies `JSON.stringify(clientProps)` never contains any substring of any `KOKUMI_READ_TOKEN` or `KOKUMI_SITES_JSON` token.
   - **Origin / SSRF Guard:** Only `https://` public origins (no `169.254.0.0/16`, `10.0.0.0/8`, `127.0.0.1` except explicit local dev fixture/localhost flag) loaded strictly from server env/config — *never* accepted from URL `?origin=` query parameters!
   - **Zero Cross-Client State Bleed:** Every React query/panel/filter component mounts with `key={activeSite.id}` and strict CSS Grid widths so switching sites cleanly resets filters and avoids layout/data mixing.
   - **CLI `--all-sites` & `--budget` Guards:** Mutual exclusion guard (`--site` + `--all-sites` -> clean `Exit 2` usage error); when `--all-sites` runs with `--budget 2k`, reserve minimum status slots for all failing/alerting sites first so silent failures are never truncated off the tail!

*Why couldn't the version below perceive this?* The standard professional omitted SSRF/origin validation, failed to reserve `--budget` space for broken sites ahead of verbose healthy ones during `--all-sites`, and didn't key client UI state on `siteId`.

### Move 37
Add a **Two-Tier Concurrency + Stale-While-Revalidate Edge Cache on the Federated Dashboard Worker** alongside **Cross-Site Health Digest Parity**:
- When an agency hosts `dashboard/` on Cloudflare Workers with 12 sites in `KOKUMI_SITES_JSON`, fanning out to 12 external origins (`48+` fetches if hitting `counts` + `posts` + `health` + `privacy` per site!) hits Cloudflare Worker's **subrequest & 10-second wall-clock comfort zone** fast if done carelessly!
- Solve it structurally: the **Fleet Triage Overview** fetches **only 1 lightweight endpoint per site (`GET /api/v1/health` + lightweight summary, or `Cache`-backed 60s TTL)** during the fleet overview load (~`N` tiny calls in parallel), and **lazy-fetches `counts`/`posts`/`privacy` only for the single `activeSite`** selected by the operator!
- That keeps subrequests tiny ($O(N)$ health pings + $O(1)$ active site), avoids exhausting Cloudflare free-plan Worker subrequests, and gives agencies sub-second fleet triage even at 25+ isolated client Workers.

*Why couldn't the version below perceive this?* The top-tier professional fanned out 4 full heavy endpoints across all N sites simultaneously — guaranteeing subrequest exhaustion, slow TTFR, and unnecessary D1 read pressure on every healthy client Worker just to render a fleet overview.
