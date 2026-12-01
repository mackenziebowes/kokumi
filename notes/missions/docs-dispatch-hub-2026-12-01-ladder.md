# The Ladder Results: `/docs` Dispatch Hub (`2026-12-01`)

### Problem Statement
Replace the falling-through generic stub at `/docs` ([`page-main.astro`](file:///home/mpb/dev/projects/kokumi/site/src/components/page-main.astro)) with a dedicated Docs Dispatch Hub grounded in [kokumi-jbtd-grid.md](file:///home/mpb/dev/projects/kokumi/notes/kokumi-jbtd-grid.md) (5 personas, 5 Glycogen Laws, Epistemic Truth Contract, sharp `0px` CSS Grid UI).

### Viewpoint/Role
Principal Developer-Experience & Glycogen-Economics Systems Architect

---

### Drunk & On Drugs
Delete the stub warning card, put five oversized gradient "START NOW" cards in a flex container, and drop an embedded mock "Ask Docs AI!" chat widget at the top of `/docs` that summarizes snippets poorly without token counts, privacy posture, or edge scope honesty.

---

### A standard professional (Tier 2)
*Hidden belief of Drunk & On Drugs:* Believed a docs landing page is decorative wallpaper or a generic LLM wrapper, unaware that vague cheerleading without clear hierarchy wastes user glycogen and causes `$0`-trust bounces.

Create dedicated static and Markdown entrypoints (`site/src/pages/docs/index.astro` and `site/src/pages/docs.md.ts`) so `/docs` never falls back to `page-main.astro`:
1. Render a sharp `0px` `InsideHeader` with concise value lead (`Self-hosted on your Cloudflare Worker at $0 SaaS cost`) and primary CTA (`/docs/quickstart`).
2. Render two cleanly separated CSS Grid sections matching `docs-quest-data.ts`:
   - **Onboarding Track (`01`..`04`):** `Quickstart`, `Self-hosting`, `API reference`, `CLI and agent skills` in a numbered grid with clear time/scope summaries and direct `.md` twin links.
   - **Audit & Reference (`Data and privacy` + `Repository README`):** Standalone security/privacy card alongside key CLI/API links.
3. Add a compact machine-readability strip linking `/llms.txt` and per-page `.md` routes cleanly above `CtaBand` (dropping the flat `RouteLists` dump).

---

### A top tier professional (Tier 3)
*Hidden belief of Standard Professional:* Believed every visitor arrives with equal setup glycogen, zero external veto pressure, and zero existing progress--overlooking asymmetric agent delegation, two-tier infrastructure honesty, and returning-operator state.

Upgrade `/docs` from a clean directory into an active **Situation Triage & Recovery Hub**:
4. **Persona / Situation Triage Strip (`CSS Grid`):** Let visitors route in `< 5 seconds` by concrete constraint:
   - *External CMS (`visit.js` CORS only)* -> `/docs/quickstart` (honestly scoping: human beacons & goals only, no edge AI bots).
   - *Cloudflare Worker + D1 (Full Edge)* -> `/docs/self-hosting` (IP-verified AI crawlers + `.md` counts + beacons).
   - *Audit Zero-PII & GDPR* -> `/docs/data-and-privacy` (`RAW_IP_OPT_IN=false`, 24h SHA-256 keys, unlinked geo).
   - *Terminal / Agent Automation* -> `/docs/cli` (15 JSON commands, `{"untrusted": "..."}` boundary, `403` `handover`).
5. **Live `kokumi.quest.v1` Resume Strip (`client:load`):** Read browser-local onboarding state (`docs-quest.ts`) directly on `/docs` so returning users see live `confirmed/4` progress, a **"Resume at next incomplete objective"** link, and a one-click **"Copy remaining for agent"** button (`buildAgentHandoff`).
6. **Codex Fault & Reference Quick-Jumps:** Dedicated compact grid jumping directly into shipped interactive Codex proof bays (`/docs/cli#cmd-health`, `/docs/cli#exit-3`, `/docs/cli#exit-4`, `/docs/api#api-counts`, `/docs/api#status-409`) so operators triage incidents in one click.
7. **Full `.md` Twin Dispatch Parity (`docs.md.ts`):** Serialize the ordered tracks, two-tier collection note, canonical `.md` routes, `/llms.txt`, and live `/docs/cli` + `/docs/api` anchors identically in `/docs.md`.

---

### Move 37 (Tier 4)
*Hidden belief of Top Tier Professional:* Believed `/docs` is still fundamentally a **navigation router** sending humans off to subpages--missing that under pure Glycogen Economics (`money -> glycogen`), `/docs` can function as a **One-Paste Delegation & Pre-Install Verification Desk** so builders and auditors finish decisions right on the threshold.

8. **Interactive Pre-Flight Delegation Dispatcher (`client:load`, pure domain + CSS Grid):** Let users toggle what they already have (`Cloudflare Worker` / `External CMS only` / `Rust CLI` / `Privacy Audit`) right on `/docs` and live-compile a **bounded Mission Envelope** (`tok` readout + single copy button) containing:
   - Exact ordered `.md` twin URLs for the selected mission (omitting irrelevant tracks).
   - Exact one-liner (`kokumi describe --format onboarding-skill`) paired with explicit safety invariants (`--dry-run`, `human: true` gates, `Exit 5` quota guard, `403` `handover` exit proof).
9. **Honest Reality & Capability Contract Matrix (`[LIVE]` vs `[SPIKE]` vs `[GAP]` + Tier A vs Tier B):** Embed an unvarnished epistemic table directly on `/docs` (with Parity in `/docs.md`) declaring shipped facts (`EDGE_CLASSIFIER [LIVE]`, `CLI_HANDOVER [LIVE]`, `DASHBOARD_UI [SPIKE]`, `CONVERSION_JOINS / SHARE_LINKS [GAP]`) and Tier A (CF Proxy) vs Tier B (`visit.js` CORS) boundaries so Nadia, Marcus, and Devon trust the docs on contact before writing a line of config.
