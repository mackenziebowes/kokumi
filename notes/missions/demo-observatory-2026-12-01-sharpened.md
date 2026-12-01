# Sharpened Mission Brief: `/demo` Epistemic Observatory (`2026-12-01`)

## North Star & Scope
- **Product JBTD-Grid:** [kokumi-jbtd-grid.md](file:///home/mpb/dev/projects/kokumi/notes/kokumi-jbtd-grid.md) (5 personas: Elena, Marcus, Devon, Priya & Bookkeeper, Nadia; 5 Glycogen & Cognition Laws; Design & Surface Trade-Off Constitution).
- **Primary Focus:** User needs first across the 5 established personas, grounded strictly in verified codebase reality (`[LIVE]` vs `[SPIKE]` vs `[GAP]`).

## Fractal JBTD of `/demo`
`/demo` is not a static screenshot or vanity chart gallery. It is a zero-setup, zero-token epistemic simulator running on real 14-day `mackenziebowes.com` telemetry ([`counts14.json`](file:///home/mpb/dev/projects/kokumi/dashboard/fixtures/counts14.json) + [`posts.json`](file:///home/mpb/dev/projects/kokumi/dashboard/fixtures/posts.json)) that lets a skeptical visitor verify Kokumi's truth contract in under 30 seconds before paying the Cloudflare Worker activation tax.

## Verified Defects in Current `/demo`
1. **Epistemic Truth Violation ([`demo-board.tsx`](file:///home/mpb/dev/projects/kokumi/site/src/components/demo-board.tsx#L34-L39)):** Displays `Unconfirmed browsers (14d)` (`19,689` hits, ~10x `People`) and `Claimed AI agents` (`25`) as equal primary KPI cards alongside `People` and `Verified AI agents` (`1,215`), breaking Law #2 (Noise-Debasement) and the Epistemic Truth Contract.
2. **Fake CLI Contract ([`demo-json-tab.tsx`](file:///home/mpb/dev/projects/kokumi/site/src/components/demo-json-tab.tsx#L15)):** Fabricates a non-existent command (`kokumi report --window 14d --format json`) and omits `{"untrusted": "..."}` prompt-injection quarantine wrapping on visitor-controlled fields (`referrer_host`, `ref`, paths).
3. **Partial-Day Baseline Distortion ([`demo-observatory.ts`](file:///home/mpb/dev/projects/kokumi/site/src/domain/demo-observatory.ts#L47-L66), [`demo-overview-tab.tsx`](file:///home/mpb/dev/projects/kokumi/site/src/components/demo-overview-tab.tsx)):** Includes trailing partial day (`2026-11-30`) in baseline median math, lacks a completed-day "What Moved" strip, and offers zero interactive day/page/source cross-inspection.
4. **Collapsed Post Scorecards ([`demo-tabs.tsx`](file:///home/mpb/dev/projects/kokumi/site/src/components/demo-tabs.tsx#L52-L87)):** Renders only a flat `14d People` column instead of Day 1 / Day 7 / Day 30 scorecards against baseline median, even though `posts.json` (`publishedAt`, `label`) and `counts14.json` (`beacon_by_day`) already support all three checkpoints.
5. **Missing Privacy & Beacon Health Proof:** No `kokumi privacy --table` stored-vs-omitted contract for Nadia, and no beacon-dip / outage health visibility (the fixture includes the `2026-11-25` `22`-hit beacon dip and verified edge counts) for Priya and Devon.
6. **Visual System Drift ([`demo-basalt-console.tsx`](file:///home/mpb/dev/projects/kokumi/site/src/components/demo-basalt-console.tsx), [`demo-tabs.tsx`](file:///home/mpb/dev/projects/kokumi/site/src/components/demo-tabs.tsx)):** Still uses `rounded-2xl` / `rounded-xl` / `rounded-lg` / pill badges and Flexbox tab bars while the rest of `site/` uses sharp `0px` corners and CSS Grid.
7. **Out-of-Sync `/demo.md` Twin ([`demo.ts`](file:///home/mpb/dev/projects/kokumi/site/src/content/demo.ts)):** Lists `Unconfirmed browsers` flatly alongside `People` and omits What Moved deltas, Day 1/7/30 scorecards, and real CLI commands.

## User Persona Jobs `/demo` Must Serve
- **Elena (Indie Builder):** Completed-day "What Moved vs rolling median" (`+122%` / `2.2x` style deltas) + Day 1 / Day 7 / Day 30 post scorecards + clean referrer breakdown.
- **Marcus (GEO Publisher):** Verified-vs-Claimed AI ledger (`GPTBot`/`PerplexityBot` IP-verified vs `ClaudeBot` UA-only) + 10x unconfirmed-browser quarantine proof (`unconfirmed-browser` = `19,689` separated from `People`).
- **Devon (Agent-First Developer):** Real CLI contracts (`kokumi moved --since 7d --budget 2k`, `kokumi agents --cited --since 14d`, `kokumi privacy --format json`, `kokumi health --site main`) with `{"untrusted": "..."}` quarantine and explicit `Exit 0/3/5` notes.
- **Priya & Bookkeeper (Web Builder & Client):** Beacon-dip / data-health honesty + a zero-jargon Client Receipt preview (explicitly banning `D1`, `beacon`, `edge`, `SHA-256`, `unconfirmed-browser`).
- **Nadia (Privacy-Accountable Eng Lead):** Live `kokumi privacy --table` invariant view (`RAW_IP_OPT_IN=false`, 0 cookies, 24-hex daily UTC `SHA-256` keys, unlinked `geo_hits`, and honest `[LIVE]`/`[GAP]` boundary).
