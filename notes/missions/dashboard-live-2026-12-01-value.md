# Economic Value Ladder: Self-Hosted Operator Dashboard (`2026-12-01`)

Grounded in [kokumi-jbtd-grid.md](file:///home/mpb/dev/projects/kokumi/notes/kokumi-jbtd-grid.md) (Law #1 Activation Tax, Law #3 Zero-Attention Equilibrium, Law #4 Asymmetric `$0` Loss Aversion, Law #5 Fiduciary Alibi).

## Current Baseline (1x)
A local spike wrapped in default shadcn sidebar chrome that hardcodes `mackenziebowes.com` and `America/Vancouver`, never fetches live `/api/v1/posts`, `/api/v1/health`, or `/api/v1/privacy`, mixes verified and claimed bots in one chart, and runs tests via Node instead of Bun.

## 10x More Economically Valuable (Deployable `[LIVE]` Operator Board)
Close the gap between the spike and the real Collector Worker:
- Wire `/api/v1/counts`, `/api/v1/posts`, `/api/v1/health`, and `/api/v1/privacy` inside `dashboard/server/source.ts` (zero tokens leaked to the browser), including explicit failure/partial-degradation handling when any optional read fails.
- Replace hardcoded `mackenziebowes.com` / `America/Vancouver` defaults with explicit env configuration (`KOKUMI_ORIGIN`, `KOKUMI_SITE`, `KOKUMI_TIMEZONE`) + deployable `bun` scripts (`test`, `deploy`, `lint:*`).
- Align all `dashboard/` surfaces to sharp `0px` CSS Grid Washi/Basalt tokens and pass `lint:css`, `lint:font`, `lint:contrast`, and `tools/file-size.ts`.
- **Economic effect:** Self-hosters can actually deploy `dashboard/` to their Cloudflare account at `$0` SaaS cost and see real live post scorecards instead of an empty table.

## 50x More Economically Valuable (Multi-Persona Operator Calm & Alibi Console)
Make every persona's blocking check resolvable in `< 30` seconds:
- **Exception-First Health & Quota Fuse:** Surface `/api/v1/health` classifier canary state, D1/Worker daily quota utilization (`limits`), and recent completed-day beacon drops at the top whenever an exception fires, staying quiet when healthy.
- **Segregated AI & `.md` Twin Ledger:** Separate `IP-Verified` operators from `Claimed` UA-only crawlers cleanly and expose `.html` vs `.md`/`/llms.txt` AI reads.
- **Live Worker Privacy Audit Tab:** Render `/api/v1/privacy` (`config` + stored-vs-omitted `rows`) right inside the board so Nadia verifies deployment parity without SSH or Wrangler guesses.
- **Interactive Cross-Filtering & Responsive Scorecards:** Click a completed day bar, path, or source to filter views in place, and render mobile-safe (`375px`) Post Scorecard cards.

## 100x More Economically Valuable (Portable Alibi Mint & Terminal Bridge)
Bridge visual human checks directly to stakeholders and terminal agents:
- **One-Click Proof Exporters:** Copy/export sanitized Markdown or JSON summaries directly from live views (What Moved briefing card for Elena, Sponsor AI Verification table for Marcus, Audit Privacy Ledger for Nadia).
- **Contextual CLI Parity Bar:** Show the exact `kokumi` CLI command matching the active board view/window (`kokumi moved`, `kokumi agents --cited`, `kokumi post <slug>`, `kokumi health`, `kokumi privacy --table`) so builders hand work smoothly back to coding agents.
