# Kokumi CLI & Worker HTTP Reference

Verified against `cli/src/domain/registry_{read,loop,onboard}.rs`, `src/lib.rs`, `src/read.rs`, and `src/write.rs` (28 live CLI commands).

## JSON Envelopes & Safety Contract

- **`SuccessEnvelope<T>` (stdout):** `{ schema_version: 1, command, site?, window?: { since, until, tz }, data, omitted?: { count, why, get }, next: string[], warnings: string[] }`.
- **`ErrorEnvelope` (stdout, human hint on stderr):** `{ schema_version: 1, error, message, fix, human: bool }`.
- **Untrusted Quarantine:** Visitor-derived strings serialize as `{"untrusted": "<sanitized-max-120-chars>"}` (Unicode NFKC normalized, bidi/control stripped).
- **`--since` Window Syntax:** `yesterday`, `7d` (or `<N>d`), or `YYYY-MM-DD`.

## Read & Analytics Commands (11)

| Command | Required Args | Optional Flags |
|---|---|---|
| `kokumi describe` | None | `--format json\|skill\|onboarding-skill`, `--skill`, `--onboarding-skill`, `-h\|--help`, `-V\|--version` |
| `kokumi health` | None | `--site <name>` |
| `kokumi moved` | None | `--since yesterday\|7d\|YYYY-MM-DD`, `--site <name>`, `--all`, `--raw`, `--budget <tokens>` |
| `kokumi post` | `<slug>` | `--site <name>` |
| `kokumi agents` | None | `--cited`, `--by-page` *(requires `--cited`)*, `--since <win>`, `--state <state>`, `--meta`, `--budget <tokens>`, `--format json\|markdown`, `--site <name>` |
| `kokumi citations` | None | `--since <win>` *(default `14d`)*, `--state <citation-state>`, `--meta`, `--budget <tokens>`, `--format json\|markdown`, `--site <name>` |
| `kokumi campaigns` | None | `--since <win>` *(default `14d`)*, `--channel <ch>`, `--campaign <c>`, `--budget <tokens>`, `--format json\|markdown`, `--site <name>` |
| `kokumi privacy` | None | `--table`, `--format json\|ts\|md\|markdown`, `--site <name>` |
| `kokumi reading` | None | `--since yesterday\|7d\|YYYY-MM-DD` *(default `14d`)*, `--path <path>`, `--site <name>` |
| `kokumi ladder` | `<name>` | `--since <win>` *(default `14d`)*, `--grain day\|hour` *(default `day`)*, `--site <name>` |
| `kokumi since` | `<marker>` | `--ladder <name>`, `--site <name>` |

## Onboarding, Setup & Campaign Link Commands (17)

| Command | Required Args | Optional Flags |
|---|---|---|
| `kokumi onboard` | None | `--site <name>`, `--format json\|human`, `--human` |
| `kokumi init` | `--url <url>` + (`--token <tok>` or `--token-env <var>`) | `--write-token <tok>`, `--write-token-env <var>`, `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi deploy` | None | `--config <file>`, `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi snippet` | None | `--platform html\|astro\|nextjs\|wordpress\|shopify\|squarespace\|wix`, `--cloudflare` *(default)*, `--external`, `--site <name>`, `--dry-run` |
| `kokumi verify` | None | `--path <path>`, `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi import` | `<umami\|plausible>` `--file <path>` | `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi goal add` | `<name>` | `--kind page_reached\|component_submitted\|tool_used\|ladder\|outbound`, `--target <val>`, repeatable `--step label=matcher\|matcher`, `--local`, `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi digest on` | None | `--schedule daily\|weekly` *(default `daily`)*, `--site <name>`, `--dry-run` |
| `kokumi handover` | None | `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi link add` | `<channel>/<slug>` `--target <path>` | `--utm-source`, `--utm-medium`, `--utm-campaign`, `--utm-content`, `--utm-term`, `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi link list` | None | `--channel <ch>`, `--format json\|markdown`, `--site <name>` |
| `kokumi link archive` | `<channel>/<slug>` | `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi token add` | `--scope read\|config\|write\|admin` `--label <text>` | `--expires 30d\|12h\|45m`, `--local`, `--site <name>`, `--dry-run` |
| `kokumi token list` | None | `--local` |
| `kokumi token revoke` | `<id>` | `--local`, `--dry-run` |
| `kokumi mark` | `<note>` | `--path <path>`, `--local`, `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi mark list` | None | `--site <name>` |

## Worker HTTP Surface (`src/`)

- **Public Beacon & Page Endpoints:**
  - `GET /visit.js` - serves collector script (`Cache-Control: public, max-age=3600`).
  - `POST /api/hit` - records `Viewed` (`visits`, `views`, `geo_hits`, optional `posts`, optional `_k`/5-field `campaign_hits`).
  - `POST /api/engaged` - updates `visible_ms` (capped at 30 minutes) and `deepest_scroll` on `views`.
  - `POST /api/events` - records component interaction events (`component_events`). Outbound clicks are `outbound:<host><path>` with kind `clicked`. Mailto clicks are `mailto:<subject>` with kind `clicked`. The address and the query string are not stored.
  - `POST /api/lead` - contact lead intake (`leads`).
  - `GET /go/:channel/:slug` - edge 302 redirector (`Cache-Control: no-store, private`, `X-Robots-Tag: noindex`), falls through to `ASSETS` when unmatched.
- **Authenticated Read API (`TokenScope::Read` via `Authorization: Bearer <token>`):**
  - `GET /api/v1/counts?days=<1..90>`
  - `GET /api/v1/citations?days=<1..90>&limit=<1..200>&state=<state>&meta=1`
  - `GET /api/v1/campaigns?days=<1..90>&limit=<1..200>&channel=<ch>&campaign=<c>`
  - `GET /api/v1/hits`, `GET /api/v1/internal`, `GET /api/v1/views`, `GET /api/v1/links`, `GET /api/v1/components`, `GET /api/v1/tools`, `GET /api/v1/geo`, `GET /api/v1/posts`, `GET /api/v1/privacy`, `GET /api/v1/health`.
  - `GET /api/v1/reading?days=<1..90>&path=<path>`
  - `GET /api/v1/ladders?name=<name>&days=<1..90>&grain=day|hour`
  - `GET /api/v1/since?marker=<id>&ladder=<name>`
- **Authenticated definition reads (`read` or `config`):**
  - `GET /api/v1/goals` (flat goals plus ladder definitions)
  - `GET /api/v1/markers`
  - `GET /api/v1/campaign-links`
- **Authenticated config writes (`config`, `write`, or `admin`, plus `Idempotency-Key`):**
  - `POST /api/v1/goals`
  - `POST /api/v1/ladders`
  - `POST /api/v1/markers`
  - `POST /api/v1/campaigns` for an active link. Archiving still requires `write` or `admin`.
- **Authenticated write (`write` or `admin`):**
  - `POST /api/v1/import`

## Page Script (`visit.js`) Meta Tags

Optional `<meta name="kokumi:*">` elements in HTML `<head>`:
- `kokumi:label` - `post`, `product`, or `offer`
- `kokumi:publishedAt` (legacy fallback `kokumi:published`) - ISO timestamp for Day 1 / 7 / 30 scorecard anchoring
- `kokumi:title` - page title stored on `posts`

## Example Responses

`GET /api/v1/reading?days=14&path=/offers` with a read token:

```json
{
  "days": 14,
  "cap_ms": 1800000,
  "floor": 5,
  "truncated": false,
  "from": "2026-11-21",
  "note": "p50 and p75 use engaged views only (visible_ms > 0 or scroll > 0). visible_ms is capped at 30 minutes. Unbeaconed views stay in engaged_sample_pct.",
  "pages": [{
    "path": {"untrusted": "/offers"},
    "total_views": 40,
    "engaged_views": 28,
    "engaged_sample_pct": 70,
    "summary": {
      "status": "measured",
      "p50_visible_ms": 42000,
      "p75_visible_ms": 90000,
      "p50_scroll_pct": 62,
      "p75_scroll_pct": 88,
      "posture": "moderate-read"
    }
  }]
}
```

When `engaged_views` is under 5, `summary` is `{"status":"below_floor","min_engaged":5,"engaged_views":2}` instead of a ratio.

`GET /api/v1/ladders?name=hire&days=14&grain=day`:

```json
{
  "ladder": "hire",
  "attribution": "same-visit",
  "grain": "day",
  "floor": 20,
  "truncated": false,
  "note": "A visit is the daily visitor key Kokumi already stores. It ends at midnight America/Vancouver. Keys and IPs are not returned.",
  "steps": [
    {"ord": 0, "label": "arrived", "visitors": 12},
    {"ord": 1, "label": "engaged", "visitors": 4, "from_previous": {"status": "below_floor", "min": 20, "reached": 4, "base": 12}}
  ],
  "by_arrival": [{
    "campaign": {"untrusted": "nl"},
    "referrer_host": {"untrusted": "news.ycombinator.com"},
    "entry_path": {"untrusted": "/offers"},
    "visitors": [12, 4, 1, 0]
  }],
  "by_time": [{"bucket": "2026-12-04", "visitors": [8, 3, 1, 0]}]
}
```

A measured band looks like `{"status":"measured","per_100":30,"low":18,"high":45,"reached":12,"base":40}`. The band is a Wilson interval. Bases under 20 stay `below_floor`.

`GET /api/v1/since?marker=mk_abc&ladder=hire`:

```json
{
  "marker": {"id": "mk_abc", "note": "shipped hire chat", "path": "/offers", "at": 1764800000000},
  "span_ms": 7200000,
  "baseline": {"from": 1764792800000, "to": 1764800000000},
  "after": {"from": 1764800000000, "to": 1764807200000},
  "truncated": false,
  "note": "Baseline is the same span immediately before the marker, capped at 14 days. Rates under the sample floor are below_floor.",
  "leading": {
    "views": {"status": "below_floor", "min": 20, "before": 6, "after": 9},
    "engaged_sample": {"status": "below_floor", "min": 20, "before_n": 6, "after_n": 9},
    "reading": {
      "before": {"status": "below_floor", "min_engaged": 5, "engaged_views": 2},
      "after": {"status": "measured", "p50_visible_ms": 38000, "p75_visible_ms": 72000, "p50_scroll_pct": 55, "p75_scroll_pct": 80, "posture": "moderate-read"}
    }
  },
  "goals": [{"ladder": "hire", "steps": [{"label": "arrived", "before": 6, "after": 9, "verdict": {"status": "below_floor", "min": 20, "before": 6, "after": 9}}]}]
}
```

Leading signals use the marker path (that path, or paths under it). Ladder steps use the ladder's own matchers. A visit is one daily visitor key, joined only inside that key. Visitor keys and IPs are not in the payload.

## Hire Page Contract

Declare the ladder with the `goal add` example in [install-and-onboard.md](install-and-onboard.md). The personal site must emit, on the same page view `visit.js` already opened:

| Step | Kokumi matcher | What the site emits |
|---|---|---|
| Arrived | `page:/offers` | The normal page beacon. |
| Engaged | `component:offers.reply` | `kokumi.event("offers.reply", {kind:"clicked"})` once per reply. |
| Got serious | `component:offers.node.pricing`, `offers.node.shipped`, or `offers.node.ready` | `kokumi.event("offers.node.pricing", {kind:"seen"})` (and the shipped and ready names) when that node is reached. |
| Acted | `mailto:Outcome inquiry`, `component:offers.copy_prompt`, or `page_prefix:/offers/` | A `mailto:` link whose subject is `Outcome inquiry` (the beacon records the subject, not the address), `kokumi.event("offers.copy_prompt", {kind:"copied"})`, or a later page view on `/offers/<slug>`. |

Same-page replies share the view timestamp with the `/offers` page view, so the engaged step still counts. A later `/offers/<slug>` view is a new page with a later timestamp. Nothing new is stored about the person: no cookie, no extra id, no visitor key in these responses.
