# Installing & Onboarding a User to Kokumi

Follow this sequence cleanly. Re-run `kokumi onboard` at any point to inspect readiness (`wrangler.jsonc`, `build/worker/shim.mjs`, Wrangler auth, local mode-600 config) and read `next_action`.

## 0. Build the CLI

From the repository root (note: use `bun` / `bunx` everywhere, never `npm`/`yarn`/`pnpm`):

```bash
cargo build --manifest-path cli/Cargo.toml --release
# Binary is at cli/target/release/kokumi (or run via `cargo run --manifest-path cli/Cargo.toml -- ...`)
```

For rebuilding the Rust/WASM Cloudflare Worker from source, install Rust + `wasm32-unknown-unknown` + `worker-build` (or use a prebuilt `build/worker/shim.mjs`).

Start or resume anytime:

```bash
kokumi onboard --format human
# Live machine-readable equivalent built into the binary:
kokumi describe --format onboarding-skill
```

## 1. Cloudflare Worker, D1 Database & Secrets Bootstrap

1. Check Wrangler auth first. If unauthenticated, **pause for human confirmation (`human: true`)** and ask the user to run:
   ```bash
   bunx wrangler login
   ```
2. Copy `wrangler.example.jsonc` to `wrangler.jsonc`:
   - Keep `"binding": "DB"`, `"database_name": "kokumi"`.
   - Set `"ALLOWED_ORIGINS"` in `"vars"` (comma-separated origins, e.g. `"https://example.com,https://www.example.com"`) if serving external sites or allowlisting off-path `/go/` targets.
   - Set `"CANONICAL_HOST"` in `"vars"` (e.g. `"example.com"`) so preview/staging hosts (`*.pages.dev`, `*.workers.dev`, `localhost`) never write to prod D1 and instead return `X-Kokumi-Dry-Run: true` diagnostics.
   - **Dynamic-site topologies (zero Kokumi fork):**
     - *Option A (Partial routes, Workers Free):* Bind Cloudflare route patterns on your domain for `/visit.js`, `/api/hit`, `/api/engaged`, `/api/events`, `/go/*` (`Beacon-Human` + `cited_confirmed` work; edge `IP-Verified-AI` GETs stay `0`).
     - *Option C (`UPSTREAM` Service Binding, Workers Free):* Add `"services": [{ "binding": "UPSTREAM", "service": "your-site-worker" }]` in `wrangler.jsonc` so Kokumi sits in front, records edge AI reads fail-open, strips/records `x-kokumi-goal`, and forwards unmatched `GET`/`POST` traffic to your site Worker.
     - *Inverted Sidecar (Site Worker stays in front):* Keep your Worker on the domain and send `ctx.waitUntil(env.KOKUMI.fetch("https://kokumi/api/internal/edge-hit", { method: "POST", headers: { "content-type": "application/json", "x-kokumi-sidecar-secret": env.SIDECAR_SECRET }, body: JSON.stringify({ path: url.pathname, query: url.search, ip: req.headers.get("cf-connecting-ip"), user_agent: req.headers.get("user-agent"), referer: req.headers.get("referer"), host: url.hostname, status: resp.status }) }))`.
     - *Tail Worker (Workers Paid, 0 ms latency):* Add `"tail_consumers": [{ "service": "kokumi-analytics" }]` to your site Worker's `wrangler.jsonc`; Kokumi exports `tail` and counts edge AI hits + `x-kokumi-goal` headers out-of-band.
3. Create D1 and paste its returned `database_id` into `wrangler.jsonc`:
   ```bash
   bunx wrangler d1 create kokumi
   ```
4. Apply the schema:
   - **Fresh database:**
     ```bash
     bunx wrangler d1 execute kokumi --remote --file schema.sql
     ```
   - **Upgrading an existing database:** apply any unapplied scripts in `migrations/` in date order, including `2026-12-05-loop.sql` once (it rebuilds `api_tokens` so the scope may be `config`, and adds `goal_ladders` and `change_markers`). Fresh installs already get those tables from `schema.sql`.
5. Set the daily visitor salt secret (required for `RAW_IP_OPT_IN=false` daily salted visitor keys):
   ```bash
   openssl rand -hex 32 | bunx wrangler secret put VISITOR_SALT
   ```
6. **Provision API auth** after `kokumi init` has saved the site URL. The CLI uses the Wrangler login from setup, hashes the secret into D1 `api_tokens`, prints the raw token once, and stores it in the local site config:
   ```bash
   kokumi token add --scope read --label owner --expires 365d
   kokumi token add --scope config --label "analytics agent"
   kokumi token list
   ```
   `config` can add and list goals, links, and markers. It cannot read visitor rows, import history, or archive links. Use `--scope write` only for `kokumi import` and `kokumi link archive`. Add `--local` when the database is a Wrangler dev database. A lost token cannot be recovered; mint another and `kokumi token revoke <id>` the old one. `READ_TOKEN` remains a fallback only while `api_tokens` has no active rows.

## 2. Deploy the Worker & Save Local Config (`deploy` -> `init`)

Note: `kokumi deploy` works *before* `kokumi init` so you can deploy first and save the live `*.workers.dev` or custom-domain URL afterward.

```bash
kokumi deploy --dry-run
kokumi deploy

kokumi init \
  --site main \
  --url https://your-site.example \
  --token-env KOKUMI_READ_TOKEN \
  --write-token-env KOKUMI_WRITE_TOKEN \
  --dry-run

# Remove --dry-run once verified (saves mode-600 config locally)
kokumi init \
  --site main \
  --url https://your-site.example \
  --token-env KOKUMI_READ_TOKEN \
  --write-token-env KOKUMI_WRITE_TOKEN
```

## 3. Instrument the Site (`snippet`)

Generate the exact copy-paste tracking snippet for the user's stack (`html`, `astro`, `nextjs`, `wordpress`, `shopify`, `squarespace`, `wix`):

```bash
# Same-origin Cloudflare proxied deployment (unlocks edge AI IP verification + .md/llms.txt + /go/):
kokumi snippet --platform astro --cloudflare --prod-host your-site.example

# External origin / non-Cloudflare host (CORS beacon mode):
kokumi snippet --platform nextjs --external --prod-host your-site.example
```

**Prod-host & localhost hygiene:** `/visit.js` automatically skips `localhost`, `127.0.0.1`, `[::1]`, and `file:` unless `data-allow-local` is present, and checks `data-prod-host` when set. Pair with `CANONICAL_HOST` in `wrangler.jsonc` so DevTools / CI on staging hosts receive `{ "dry_run": true, "would_record": ..., "warnings": [...] }` with header `X-Kokumi-Dry-Run: true` instead of polluting prod D1.

**Human pause gate:** If the user manages an external CMS (WordPress, Shopify, Squarespace, Wix) or another repo, pause and hand them the snippet cleanly to paste.

### Optional Post Scorecard & Strict-CSP Conversion Tags

To unlock Day 1 / 7 / 30 baselines in `kokumi post <slug>` and strict-CSP confirmation events (e.g., rendering `?sent=1` without inline JS or query-string `page_reached` goals), add optional `<meta name="kokumi:*">` tags in `<head>`:

```html
<meta name="kokumi:label" content="post" />        <!-- post | product | offer -->
<meta name="kokumi:publishedAt" content="2026-12-02T10:00:00-07:00" />
<meta name="kokumi:title" content="Post Title" />
<!-- Optional declarative conversion (fires component_submitted on load; also supports data-kokumi-event): -->
<meta name="kokumi:event" content="contact_form:submitted" />
```

For dynamic SSR `POST` handlers (such as `POST /api/contact` -> `303 /contact?sent=1`), emit response header `x-kokumi-goal: contact_submitted`; `UPSTREAM` and `tail` capture it server-side and strip it before reaching the browser. Note: `page_reached` goals reject `?` and `#` because `/api/hit` strips query strings.

## 4. Verify Live Collection (`verify`)

```bash
kokumi verify --dry-run
kokumi verify --path /__kokumi_verify
```

`kokumi verify` sends a synthetic beacon hit and checks `/api/v1/views` to prove end-to-end Worker + D1 ingestion.

## 5. Optional History Import (`import`)

Bring existing Umami or Plausible exports (CSV/JSON) without dropping or rewriting history:

```bash
kokumi import plausible --file ./plausible-export.csv --dry-run
# Re-run live with the idempotency key printed by --dry-run:
kokumi import plausible --file ./plausible-export.csv --idempotency-key <KEY>
```

## 6. Conversion Goals (`goal add`)

**Human pause gate:** Ask the user what real conversion matters on their site before writing goals.

```bash
kokumi goal add lead_submitted --kind page_reached --target /thanks --dry-run
kokumi goal add lead_submitted --kind page_reached --target /thanks --idempotency-key <KEY>
```

Allowed kinds: `page_reached`, `component_submitted`, `tool_used`, `ladder`, and `outbound`.

`goal add`, `link add`, and `mark` mint a 12 hour `config` token themselves when the site has neither a config token nor a write token.

A ladder is ordered steps. Each step is `label=matcher|matcher`. Matcher kinds are `page:/path`, `page_prefix:/path/`, `component:name`, `outbound:host/path`, `mailto:subject`, and `tool:name`.

```bash
kokumi goal add hire --kind ladder \
  --step arrived=page:/offers \
  --step engaged=component:offers.reply \
  --step serious=component:offers.node.pricing|component:offers.node.shipped|component:offers.node.ready \
  --step acted=mailto:Outcome inquiry|component:offers.copy_prompt|page_prefix:/offers/
kokumi ladder hire --since 14d --grain day
```

The hire page has to emit those component names itself. Kokumi does not invent them. Outbound `http(s)` clicks and `mailto:` subjects are captured by `visit.js` (query strings and email addresses are dropped).

```bash
kokumi goal add cadence-github --kind outbound --target github.com/mb/cadence
kokumi mark "shipped hire chat" --path /offers
kokumi since <marker-id> --ladder hire
kokumi reading --since 14d --path /offers
```

## 7. Scheduled Digests (`digest on`)

Generate cron or systemd user timer definitions cleanly:

```bash
kokumi digest on --schedule daily
kokumi digest on --schedule weekly
```

## 8. Mandatory Least-Privilege Handover (`handover`)

Before finishing onboarding, revoke a temporary write token if you minted one, then run handover:

```bash
kokumi token revoke <write-token-id>
kokumi handover --dry-run
kokumi handover
```

`kokumi handover` removes `write_token` from local config and probes a write route with the read token to confirm `403 insufficient_scope` (`least_privilege_verified: true`). A saved `config` token stays, so goals, links, and markers can still be declared. From here onward, consult [cookbooks.md](cookbooks.md).

## 9. Optional Self-Hosted Dashboard (`dashboard/`)

`dashboard/` deploys as a separate Cloudflare Worker (or Bun dev server via `bun run --cwd dashboard dev`) so `KOKUMI_READ_TOKEN` stays server-side and never reaches the browser:

- Secret: `bunx wrangler secret put KOKUMI_READ_TOKEN` (inside `dashboard/`)
- Vars: `KOKUMI_ORIGIN` (collector URL), `KOKUMI_SITE` (display label), `KOKUMI_TIMEZONE` (IANA zone, default `UTC`)
- Local fixture mode (no collector needed): `KOKUMI_USE_FIXTURE=1`
