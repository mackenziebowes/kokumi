# The Ladder Results: Zero-Friction Onboarding (`2026-12-02`)

---

## Problem 1: Edge AI Reads on Dynamic Sites Without Forking Kokumi

### Problem Statement
Allow dynamic Cloudflare Worker sites (like an Astro SSR site with `POST /api/contact` and `/privacy.md`) to get full edge `IP-Verified-AI` Read-vs-Cited tracking without forking Kokumi's Worker code.

### Viewpoint/Role
Edge Systems Architect / Cloudflare Workers Platform Engineer

### Drunk & On Drugs
Clone Kokumi into the client repo, copy-paste the `PROJECTS` `if` block in `src/lib.rs`, rename it `TIMELESSPHOTO`, and hardcode the client's routes. Or `fetch("https://timelessphoto.ca" + path)` from inside Kokumi (creating an infinite proxy loop or losing the real `cf-connecting-ip`), or tell them to rip out Astro SSR and dump static HTML into `assets/`.

### A standard professional
Add an optional `UPSTREAM` Cloudflare Service Binding in `src/lib.rs` `serve()`: if `env.service("UPSTREAM")` is bound in `wrangler.jsonc`, forward all unmatched requests (all HTTP methods, not just `GET`) to `UPSTREAM`; otherwise fall back to `env.assets("ASSETS")`. Document both Option A (partial route patterns) and Option C (`UPSTREAM` service binding) in `wrangler.example.jsonc` and the onboarding docs.

*Why the version below couldn't perceive this:* It assumed Kokumi's Rust source has to know about specific client apps or own their static build output, rather than modeling the upstream site as a generic configurable binding.

### A top tier professional
Recognizes that putting Kokumi *in front of* the client's Worker as a reverse proxy makes analytics a single point of failure (`let db = db_of(&env)?;` in `src/lib.rs` currently runs before `wait_until`, so a bad D1 binding returns `500` to visitors!) and hijacks ownership of the client's custom domain routes.
1. Model `serve()` as an explicit discriminated union (`Upstream` | `Assets` | `CollectorOnly`), fail-open on every analytics error (never let `db_of` fail a visitor's response), and bypass `classify`/`hit_of` completely on non-`GET` methods so `UPSTREAM` works safely on the Cloudflare Free plan.
2. Also support an **inverted sidecar** pattern where the client's Worker stays in front on its domain and calls `ctx.waitUntil(env.KOKUMI.fetch(...))` over a Service Binding to report edge hits asynchronously.

*Why the version below couldn't perceive this:* It assumed Kokumi must sit *in front of* the origin (reverse-proxy topology) to observe edge traffic, silently accepting that analytics becomes part of the site's critical path and domain routing.

### Move 37
Take Kokumi out of the request path altogether for edge AI crawler counting by supporting **Cloudflare Tail Workers**. In the client's `wrangler.jsonc`, add `"tail_consumers": [{"service": "kokumi-site"}]`. Kokumi implements `#[event(tail)]`, receiving every completed request's URL, method, status, and headers (`cf-connecting-ip`, `user-agent`, `referer`) out-of-band: 0 ms latency, zero blast radius, zero code changes in Astro, zero domain route takeover, paired with Option A's 5 route patterns for beacons and `/go/` links. *(Ship `UPSTREAM` + inverted sidecar for Workers Free and `#[event(tail)]` for Workers Paid.)*

*Why the version below couldn't perceive this:* It assumed observing an edge HTTP request requires executing inside the request's synchronous `fetch()` lifecycle.

---

## Problem 2: Conversion-Goal Query-String Catch (`/contact?sent=1`) & CSP-Safe Events

### Problem Statement
Prevent silent conversion-goal misconfigurations when a site redirects to a query-string URL like `/contact?sent=1` (since `/api/hit` strips query strings), and make it easy to record those conversions cleanly under strict CSP.

### Viewpoint/Role
Analytics Instrumentation & API Contract Designer

### Drunk & On Drugs
Stop stripping query strings in `/api/hit` and store `location.pathname + location.search` verbatim in `views.path` — exploding cardinality across `?fbclid=`, `?gclid=`, and `?utm_*` and leaking query-string PII into D1.

### A standard professional
1. Validate `page_reached` goals in `src/write/goals.rs` and CLI `goal add` to reject `?` or `#` (or targets not starting with `/`), with a clear error pointing to a dedicated path (`/contact/thanks`) or `component_submitted`.
2. Expose `window.kokumi.event(...)` in `assets/visit.js` reusing the internal `view` UUID so client JS can fire `/api/events` linked to the current view.

*Why the version below couldn't perceive this:* It treated raw URLs as harmless strings and didn't see that query strings destroy canonical path cardinality and risk PII leakage.

### A top tier professional
Notices that `window.kokumi.event(...)` has a `defer` load-order race and encourages inline `<script>` tags that fight strict `Content-Security-Policy: script-src 'self'` headers. Keep `page_reached` strict and extend Kokumi's declarative `<meta>` contract in `visit.js`: `<meta name="kokumi:event" content="...">` and `data-kokumi-event`, rendered by Astro when `?sent=1` is present, automatically attached to the active `view` UUID with zero inline JS and zero CSP changes.

*Why the version below couldn't perceive this:* It assumed triggering a custom analytics event from a server-rendered confirmation state requires imperative client-side JavaScript.

### Move 37
Stop routing a **server-side conversion** through the browser just to send it back to the server. `POST /api/contact` already succeeded on the server before redirecting to `/contact?sent=1`. Reuse Kokumi's `x-tool-outcome` record-and-strip pattern (`src/tool/forward.rs`, `src/tool/record.rs`): let the upstream `POST /api/contact` response emit `x-kokumi-goal: <name>`. Kokumi (`UPSTREAM` proxy or `tail` event) records the conversion server-side and strips the header before the `303` reaches the browser — zero JS, zero ad-blocker loss, zero refresh double-counts.

*Why the version below couldn't perceive this:* It assumed a conversion that occurred in a server `POST` handler must be smuggled through a redirect into the browser DOM and beaconed back to the server to be counted.

---

## Problem 3: Preventing Staging / Preview / Localhost Pollution of Prod D1

### Problem Statement
Ensure local development (`localhost`), staging, and Cloudflare preview deployments never pollute a site's production Kokumi D1 database.

### Viewpoint/Role
Developer Experience & Data Integrity Engineer

### Drunk & On Drugs
Tell the user to comment out `<script defer src="/visit.js">` locally and remember to uncomment it before pushing to prod, or mentally subtract test traffic from D1 counts.

### A standard professional
Update `kokumi snippet` (including `--platform astro`) and onboarding docs with an optional `--prod-host` / host-guard pattern.

*Why the version below couldn't perceive this:* It assumed human discipline prevents accidental test writes or that polluted rows can be cleanly separated after the fact.

### A top tier professional
Notices that `import.meta.env.PROD` is still `true` in `astro preview` on `localhost:4321` and on `*.pages.dev`/`*.workers.dev` staging deploys. Enforce production-only ingestion at the **collector boundary**:
1. `assets/visit.js` skips sending on `localhost`, `127.0.0.1`, `[::1]`, or `file:` (unless `data-allow-local` is set).
2. The Worker enforces an optional `CANONICAL_HOST` var in `wrangler.jsonc` so non-canonical hosts (`*.pages.dev`, `*.workers.dev`, `staging.*`) never write to prod D1.

*Why the version below couldn't perceive this:* It pushed a data-integrity invariant out to every client's template code instead of enforcing it once at the ingestion boundary.

### Move 37
Turn non-production traffic from a **pollution hazard** into a **live contract-verification mode**. When a beacon or edge hit arrives from a non-canonical host (`CANONICAL_HOST` mismatch or local dry-run), never write to D1; instead run the full parser, classifier, goal matcher, and `<meta name="kokumi:*">` extractor in memory and return `X-Kokumi-Dry-Run: true` plus structured JSON diagnostics/warnings (e.g., stripped query strings, parsed post metadata, matched goal) so developers and CI verify instrumentation live before shipping.

*Why the version below couldn't perceive this:* It assumed non-production analytics traffic only has two possible dispositions — "pollute prod" or "silently drop" — missing that staging/dev is the exact moment you want telemetry contract feedback.
