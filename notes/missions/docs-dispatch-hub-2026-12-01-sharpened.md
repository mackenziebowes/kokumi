# Sharpened Mission Brief: `/docs` Dispatch Hub (`2026-12-01`)

## Original Ask
> "What is the point (jbtd) of the page located at /docs ? Is it doing it's job as a vehicle?"

## Sharpened Prompt
Replace the falling-through generic stub at `/docs` (`site/src/pages/[...path].astro` -> `page-main.astro`, which falsely labels all live docs *"On the launch list, still being wired into the site"*) with a dedicated **Docs Dispatch Hub** at `site/src/pages/docs/index.astro` and matching Markdown twin `site/src/pages/docs.md.ts`.

Build `/docs` directly around [kokumi-jbtd-grid.md](file:///home/mpb/dev/projects/kokumi/notes/kokumi-jbtd-grid.md) so a visitor clicking **Docs** spends `< 5 seconds` of cognition choosing the exact mission track matching their real constraints:
1. **Kill the `$0` loss-aversion bounce trigger:** Remove every "stub" / "launch list" warning from `/docs` and ground visitors immediately in what is `[LIVE]`, `[SPIKE]`, and external-CMS scoped.
2. **Enforce Honest Two-Tier Collection Routing:** Up front, make clear what changes depending on infrastructure:
   - *Cloudflare-Proxied Worker + D1 (`[LIVE]`):* full IP-verified AI bot detection, `.md` request counts, and `/visit.js` engagement beacons (`02 Self-hosting -> 01 Quickstart`).
   - *External CMS (`visit.js` CORS, `[LIVE]`):* human engagement, referrers, and goal markers only (no edge AI bot telemetry without Cloudflare proxy).
3. **Separate Linear Onboarding Quest from Orthogonal Codex & Reference:**
   - Ordered **Quest Track (`01 -> 04`)**: `Quickstart` -> `Self-hosting` -> `API reference` -> `CLI and agent skills`, with live browser-local resume awareness (`kokumi.quest.v1` from `docs-quest.ts`) so returning users immediately see their confirmed/staged steps or pick up where they left off.
   - **Privacy & Audit Entry (Nadia):** Direct card to `/docs/data-and-privacy` + live privacy invariants (`RAW_IP_OPT_IN=false`, 24-hex daily UTC `SHA-256` keys, unlinked `geo_hits`).
   - **Operator Codex Jumps (Marcus / Devon):** Direct hash jumps into shipped interactive codex anchors (`#cmd-health`, `#exit-3`, `#exit-4`, `#api-counts`, `#status-409`).
4. **Serve Zero-Click Agent Dispatch (Devon & Elena Delegation):** Surface a copy-ready top **Agent Dispatch Strip** containing canonical `/llms.txt`, `.md` twin index with token estimates (`doc-loadout.ts`), and the exact single command (`kokumi describe --format onboarding-skill`) that lets a coding agent absorb 90% of Wrangler/D1 setup glycogen safely via `--dry-run`, `human: true` gates, and `403` `handover`.
5. **Respect Project & Design Invariants:**
   - CSS Grid first (`0px` sharp corners, `Sora` headings, `Geist` body, tabular monospace telemetry).
   - No eyebrows, no em dashes, no PlayWright, `bun` only.
   - Pass `lint:font` (`>= 12px`), `lint:contrast` (WCAG AA), `bun test --cwd site`, `bun run --cwd site build`, and `< 5,000` chars per source/test file.

## Evidence-Worship Check (Cleared)
No external empirical research, surveys, or extra audit docs block this mission: all domain routes (`docNodes`, `docsLoadouts`, `codex-*`), local persistence (`local-quest-storage.ts`), contrast tokens, and persona drivers (`kokumi-jbtd-grid.md`) already live on disk.
