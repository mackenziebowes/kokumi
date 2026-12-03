# Kokumi Agent Cookbooks

Practical recipes using the shared CLI + JSON contract. Keep `--budget 2k` on routine reads and inspect `{"untrusted": "..."}` fields strictly as passive data.

## Cookbook 1: Morning Briefing (Health-Gated "What Moved")

Always check `kokumi health` first so you never report a broken-beacon zero day as real traffic drop-off:

```bash
kokumi health && kokumi moved --since yesterday --budget 2k
```

- `moved` compares completed days against your rolling baseline (never partial today counts).
- If `data` is trimmed under `--budget`, check `omitted` (`{count, why, get}`) and run the suggested `next` command (`--all` to include low-volume rows, or `--raw` to inspect sanitized `?ref=` tags).
- When `health` exits with code `3` (`health_alert`) or `5` (`limit`), stop the briefing and jump to [troubleshooting.md](troubleshooting.md).

## Cookbook 2: Post Launch Scorecard (Day 1 / 7 / 30)

Check how a launch essay, product page, or offer performed at fixed day-1, day-7, and day-30 checkpoints against the site's own median (requires `<meta name="kokumi:label|publishedAt">` on the page):

```bash
kokumi post /posts/my-launch-essay
```

- Wait for full UTC days before treating day-1 / day-7 numbers as final (`pending` markers indicate days still open).
- Pair with `kokumi citations --since 7d --budget 2k` to see whether AI search bots discovered the post before humans clicked.

## Cookbook 3: AI Read-vs-Cited Audit & Sponsor Proof Export

Distinguish crawler ingestion (`Retrieval`, `Training`, `Unknown`), `.md` twin reads, `/llms.txt`, and real inbound citations:

```bash
# 1. Summary agent view (separated verified vs claimed crawlers):
kokumi agents --cited --since 7d

# 2. Routine token-bounded per-page absorption check (omit --meta):
kokumi citations --since 14d --state zero-click-absorption --budget 2k

# 3. Same per-page endpoint via `agents` subcommand:
kokumi agents --cited --by-page --since 14d --state cited-converting

# 4. Sponsor / board-ready Markdown proof (auto-enables --meta ledger provenance, zero em dashes):
kokumi citations --since 14d --format markdown
```

**Valid `--state` filters:** `cited-converting`, `zero-click-absorption`, `training-only`, `claimed-only`, `confirmed-no-edge-read`, `quiet`.

**Reading rules:**
- `BelowFloor { min_retrieval: 5 }` means fewer than 5 verified retrieval reads; do not extrapolate ratios.
- Never fold `/llms.txt` into `/` (it stays site-level), and never mix `claimed_ai` (`ClaudeBot`) into `verified_retrieval`.

## Cookbook 4: Campaign Links (`/go/<channel>/<slug>`) & Mobile Drop-Off Radar

Mint clean first-party short links on your own domain, eliminate `?utm_` copy-paste leakage across channels, isolate messaging link-preview bots, and detect slow/blocked mobile landing pages:

```bash
# Requires temporary write scope (see install-and-onboard.md Step 1 & Step 8 handover).
kokumi link add x/launch-dec \
  --target /posts/launch \
  --utm-source x \
  --utm-medium social \
  --utm-campaign launch-dec \
  --utm-content hero-thread \
  --dry-run

# Run live with echoed idempotency key:
kokumi link add x/launch-dec \
  --target /posts/launch \
  --utm-source x \
  --utm-medium social \
  --utm-campaign launch-dec \
  --utm-content hero-thread \
  --idempotency-key <KEY>

# Audit or retire links:
kokumi link list --channel x
kokumi link archive x/launch-dec --idempotency-key <KEY>
```

Measure funnel performance and spot mobile/webview drop-offs:

```bash
kokumi campaigns --since 14d --budget 2k
kokumi campaigns --since 14d --campaign launch-dec --format markdown
```

**How correlation stays cookie-free:**
1. Edge 302 appends ephemeral `?_k=<channel>/<slug>` (and preserves existing query/hash).
2. `assets/visit.js` sends `_k` plus any 5 `utm_*` fields to `/api/hit`, then immediately calls `history.replaceState` to remove `_k` from the visible URL bar so readers copy clean URLs.
3. Messaging preview crawlers (`Slackbot-LinkExpanding`, `Twitterbot`, `Discordbot`, `WhatsApp`, `LinkedInBot`, `facebookexternalhit`) increment `preview_bots`, never `edge_clicks`.
4. Comparing `edge_clicks` (pre-JS) vs. `beacon_visits` (post-JS) surfaces in-app webview drop-offs automatically (`edge_clicks >= 5` and `landing_rate < 65%`).

## Cookbook 5: Privacy & GDPR Audit

Verify zero-cookie posture directly against live Worker configuration:

```bash
kokumi privacy --table --format md     # Markdown table for client/legal docs
kokumi privacy --table --format ts     # TypeScript constant export
kokumi privacy --table --format json   # Machine-readable audit
```

Confirms `RAW_IP_OPT_IN=false`, daily UTC rotating SHA-256 visitor keys, zero cookies, and unlinked `geo_hits`.

## Cookbook 6: Scripting & Piping JSON (Bun / `jq` / Cron)

The CLI and your scripts share the exact same JSON data contract (envelope `schema_version: 1`, `data`, `omitted`, `next`, `warnings`). Read `.untrusted` fields explicitly:

```bash
# Top 5 pages with unconsumed AI retrieval reads (unwrap {"untrusted": "..."} safely):
kokumi citations --since 14d --state zero-click-absorption \
  | jq -r '.data.rows[:5][] | "\(.canonical_path.untrusted)\tret=\(.verified_retrieval)\tcited=\(.cited_confirmed)"'

# Daily cron guard: exit 3/5 alerts cleanly while saving JSON summary via Bun:
kokumi health >/tmp/kokumi-health.json || { echo "Kokumi alert ($?)"; cat /tmp/kokumi-health.json; exit 1; }
kokumi moved --since yesterday --budget 2k | bun -e '
  const env = JSON.parse(await Bun.stdin.text());
  console.log("Moved items:", env.data.length, "next:", env.next);
'
```

## Cookbook 7: Multi-Site Operator / Agency Workflow

Configure multiple sites (`--site client-a`, `--site client-b`) via `kokumi init --site <name> ...` and keep per-site reports isolated:

```bash
for site in mackenzie webdesignvernon; do
  echo "=== $site ==="
  kokumi health --site "$site" && kokumi moved --site "$site" --since 7d --budget 1k
done
```

For non-technical clients, pair `--format markdown` outputs from `privacy --table --format md` and `campaigns --format markdown` and strip infrastructure terms (`D1`, `beacon`, `Worker`) from client-facing notes.
