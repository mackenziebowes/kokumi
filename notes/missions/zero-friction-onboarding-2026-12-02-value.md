# Value Analysis: Zero-Friction Onboarding (`2026-12-02`)

Grounded in the behavioural microeconomics of `notes/kokumi-jbtd-grid.md`:
- **Activation Tax & Agent Delegation:** At `$0` SaaS rent, setup glycogen is 100% of the clearing price.
- **Asymmetric `$0` Loss Aversion:** Self-hosters and agencies fear breaking production routes, leaking PII/CSP, or polluting D1 far more than missing extra charts.
- **Noise-Debasement Law:** Accurate separation of human conversions, `IP-Verified-AI` reads, and test traffic creates trust.

## 10x Economic Value
Any dynamic Cloudflare Worker site (Astro SSR, Hono, Next.js on Workers) installs Kokumi **without forking the repository**, **without silent query-string conversion bugs**, and **without localhost/staging pollution** in prod D1.
- Agencies (**Priya**) drop client onboarding from custom Rust edits + manual template debugging to a repeatable `wrangler.jsonc` + `kokumi snippet` flow.

## 50x Economic Value
Kokumi becomes **zero-blast-radius, strict-CSP-safe observability**:
- **Tail Worker (`#[event(tail)]`) & Inverted Sidecar** options keep Kokumi off the site's critical request path (`0 ms` latency, zero downtime risk to `POST /api/contact`).
- **Declarative `<meta name="kokumi:event">` / `data-kokumi-event`** and **server-side `x-kokumi-goal` headers** let strict-CSP sites (`script-src 'self'`) record real form/API conversions without inline JS, ad-blocker drop-off, or refresh double-counts.

## 100x Economic Value
Non-canonical environments (`localhost`, `*.pages.dev`, `*.workers.dev`, `staging.*`) transform from a **data-pollution hazard** into a **live self-verifying telemetry contract**:
- Instead of silently dropping or corrupting D1, Kokumi executes the full parser, classifier, goal matcher, and `<meta name="kokumi:*">` extractor in memory and emits `X-Kokumi-Dry-Run` + structured JSON diagnostics.
- Coding agents (**Devon**) and CI pipelines can prove every beacon, goal, and post scorecard contract in DevTools or automated tests before a single byte ships to production.
