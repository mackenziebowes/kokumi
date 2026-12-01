# Sharpened Mission Brief: Self-Hosted Operator Dashboard (`dashboard/`: `[SPIKE]` -> `[LIVE]`) (`2026-12-01`)

## North Star & Scope
- **Product JBTD-Grid:** [kokumi-jbtd-grid.md](file:///home/mpb/dev/projects/kokumi/notes/kokumi-jbtd-grid.md) (5 personas: Elena, Marcus, Devon, Priya & Bookkeeper, Nadia; 5 Glycogen & Cognition Laws; Design & Surface Trade-Off Constitution).
- **Reality Boundary:** Promote `dashboard/` from local `[SPIKE]` to deployable `[LIVE]` using the Collector Worker's already-shipped read endpoints (`src/read/{counts,posts,health,privacy}.rs`), while honestly excluding Worker `[GAP]`s (multi-site federation, conversion joins, public zero-jargon Client Share links).

## Fractal JBTD of `dashboard/`
Under Law #3 (Completed-Day & Zero-Attention Equilibrium), nobody wants to live in an analytics dashboard. `dashboard/` is a **30-second Operator Calm & Alibi Console** running on the user's own Cloudflare account (`$0` SaaS rent, `KOKUMI_READ_TOKEN` strictly server-side in [`dashboard/worker/index.ts`](file:///home/mpb/dev/projects/kokumi/dashboard/worker/index.ts)) that answers *"Did anything move or break on completed days?"* and mints portable proof artifacts for sponsors, legal counsel, and peers.

## Verified Gaps in Current `dashboard/` Spike
1. **Incomplete Server Hydration ([`source.ts`](file:///home/mpb/dev/projects/kokumi/dashboard/server/source.ts)):** Live mode only fetches `/api/v1/counts`. It never fetches `/api/v1/posts` (`src/read/posts.rs`, `{ posts: [{ path, title, published_at, label }], truncated }`), `/api/v1/health` (`src/read/health.rs`, `{ canary, limits }`), or `/api/v1/privacy` (`src/read/privacy.rs`, `{ config, rows }`), leaving `PostTable` empty and hiding outage/quota/privacy proof against a real Worker.
2. **Hardcoded Author Defaults ([`worker/index.ts`](file:///home/mpb/dev/projects/kokumi/dashboard/worker/index.ts), [`wrangler.jsonc`](file:///home/mpb/dev/projects/kokumi/dashboard/wrangler.jsonc), [`post-table.tsx`](file:///home/mpb/dev/projects/kokumi/dashboard/src/components/post-table.tsx)):** Defaults `KOKUMI_SITE` and fallback `KOKUMI_ORIGIN` to `mackenziebowes.com`, and hardcodes `America/Vancouver` formatting in `PostTable` instead of configurable env vars (`KOKUMI_TIMEZONE` / UTC fallback) and neutral self-host templates.
3. **Node / npx Tooling Drift ([`dashboard/package.json`](file:///home/mpb/dev/projects/kokumi/dashboard/package.json), [`wrangler.jsonc`](file:///home/mpb/dev/projects/kokumi/dashboard/wrangler.jsonc)):** Test script uses `node --experimental-strip-types --test` instead of `bun test`, and `wrangler.jsonc` comments instruct `npx wrangler` instead of `bunx wrangler`.
4. **Generic Starter Chrome & Unlayered CSS Drift:** Still uses default shadcn starter framing (`SidebarProvider`, puffy `rounded-xl` gradient cards, Flexbox toolbars) instead of Kokumi's sharp `0px` Washi/Basalt CSS Grid system and layered CSS contracts (`tokens.css` / `@layer base` / `@layer components` / `lint:css` / `lint:font` / `lint:contrast`).
5. **Conflated AI & Missing `.md` Breakdown ([`agent-panel.tsx`](file:///home/mpb/dev/projects/kokumi/dashboard/src/components/agent-panel.tsx)):** Mixes `IP-Verified` and `Claimed` bots in one chart and ignores `EdgeRow.kind` (`.html` vs `.md` / `/llms.txt`), even though `aggregate.ts` already parses `kind` (`twin`).

## Persona Jobs `dashboard/` Must Serve
- **Elena:** Completed-day What Moved strip + live `/api/v1/posts` Day 1/7/30 scorecards + clean referrer breakdown.
- **Marcus:** Strict separation of `IP-Verified` vs `Claimed` AI crawlers + `.md` vs `.html` read shares + quarantined `Unconfirmed-Browser` noise.
- **Devon:** Exception-first `/api/v1/health` canary & Cloudflare quota fuse alerts (`limits`) + exact equivalent `kokumi` CLI commands.
- **Nadia:** Live `/api/v1/privacy` stored-vs-omitted contract directly from the deployed Worker.
- **Priya:** Loud beacon-dip / outage visibility plus clean `$0` per-client single-Worker deploy ergonomics.
