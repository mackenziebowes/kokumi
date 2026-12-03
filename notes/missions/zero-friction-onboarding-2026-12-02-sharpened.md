# Sharpened Request: Zero-Friction Onboarding (`2026-12-02`)

## Context & Source Feedback
Real-world onboarding on an Astro SSR Cloudflare site (`timelessphoto.ca`, with `POST /api/contact`, `/privacy.md`, strict CSP in `privacy.ts`, and `?sent=1` redirects) exposed three classes of onboarding friction in Kokumi:

1. **Dynamic-site edge AI tracking fork:** Kokumi's `serve()` in `src/lib.rs` currently falls through only to static `ASSETS` (plus a hardcoded `PROJECTS` binding for `/projects`). Dynamic Cloudflare Worker sites must either settle for partial route patterns (`/visit.js`, `/api/hit`, `/api/engaged`, `/api/events`, `/go/*` — leaving edge `IP-Verified-AI` reads at `0`) or fork Kokumi to add a custom Service Binding.
2. **Silent query-string conversion trap & CSP friction:** `/api/hit` strips query strings (`?` and `#`), so configuring a `page_reached` goal like `/contact?sent=1` silently matches *every* `/contact` page view without error. Meanwhile, `visit.js` keeps `view` trapped inside its IIFE closure, blocking sites from firing `/api/events` linked to the active view, and imperative inline scripts conflict with strict `Content-Security-Policy` headers.
3. **Staging/preview pollution & lack of dry-run contract verification:** Every site has to hand-roll host guards in templates (e.g., `BaseLayout.astro`) to keep `localhost`, `*.pages.dev`, `*.workers.dev`, and staging builds from polluting prod D1, and has no way to inspect what Kokumi parsed without hitting prod.

## Sharpened Mission Objective
Eliminate all three onboarding friction surfaces in Kokumi itself so **Priya** (agency builder), **Devon** (agent-first operator), and **Nadia** (privacy/CSP lead) from `notes/kokumi-jbtd-grid.md` can deploy Kokumi onto any static or dynamic Cloudflare site in one pass with:
- Zero Kokumi forks (supporting `UPSTREAM` Service Binding with fail-open semantics, inverted sidecar intake, and `#[event(tail)]` Cloudflare Tail Worker consumption).
- Zero silent goal mismatches and zero CSP regressions (strict `page_reached` `?`/`#` validation, `window.kokumi.event(...)`, declarative `<meta name="kokumi:event">` / `data-kokumi-event`, and server-side `x-kokumi-goal` header capture + stripping).
- Zero staging/localhost D1 pollution (collector-boundary `localhost` skip + `CANONICAL_HOST` guard + `kokumi snippet --prod-host`) paired with live non-canonical dry-run contract telemetry (`X-Kokumi-Dry-Run`).

## Evidence-Worship Culling
- Do **not** block implementation on external case studies, third-party Astro benchmark audits, or live Cloudflare account deployments.
- All required runtime contracts (`src/lib.rs`, `src/page.rs`, `src/write/goals.rs`, `src/tool/forward.rs`, `assets/visit.js`, `cli/src/domain/{goals,snippet}.rs`, `dashboard/server/visit-contract.test.ts`) are already in this repository and verified locally via `cargo test`, `bun test`, and `bun tools/file-size.ts`.
