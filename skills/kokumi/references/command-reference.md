# Kokumi CLI & Worker HTTP Reference

Verified against `cli/src/domain/registry_{read,onboard}.rs`, `src/lib.rs`, `src/read.rs`, and `src/write.rs` (20 live CLI commands).

## JSON Envelopes & Safety Contract

- **`SuccessEnvelope<T>` (stdout):** `{ schema_version: 1, command, site?, window?: { since, until, tz }, data, omitted?: { count, why, get }, next: string[], warnings: string[] }`.
- **`ErrorEnvelope` (stdout, human hint on stderr):** `{ schema_version: 1, error, message, fix, human: bool }`.
- **Untrusted Quarantine:** Visitor-derived strings serialize as `{"untrusted": "<sanitized-max-120-chars>"}` (Unicode NFKC normalized, bidi/control stripped).
- **`--since` Window Syntax:** `yesterday`, `7d` (or `<N>d`), or `YYYY-MM-DD`.

## Read & Analytics Commands (8)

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

## Onboarding, Setup & Campaign Link Commands (12)

| Command | Required Args | Optional Flags |
|---|---|---|
| `kokumi onboard` | None | `--site <name>`, `--format json\|human`, `--human` |
| `kokumi init` | `--url <url>` + (`--token <tok>` or `--token-env <var>`) | `--write-token <tok>`, `--write-token-env <var>`, `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi deploy` | None | `--config <file>`, `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi snippet` | None | `--platform html\|astro\|nextjs\|wordpress\|shopify\|squarespace\|wix`, `--cloudflare` *(default)*, `--external`, `--site <name>`, `--dry-run` |
| `kokumi verify` | None | `--path <path>`, `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi import` | `<umami\|plausible>` `--file <path>` | `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi goal add` | `<name>` `--target <val>` | `--kind page_reached\|component_submitted\|tool_used` *(default `page_reached`)*, `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi digest on` | None | `--schedule daily\|weekly` *(default `daily`)*, `--site <name>`, `--dry-run` |
| `kokumi handover` | None | `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi link add` | `<channel>/<slug>` `--target <path>` | `--utm-source`, `--utm-medium`, `--utm-campaign`, `--utm-content`, `--utm-term`, `--site <name>`, `--dry-run`, `--idempotency-key <key>` |
| `kokumi link list` | None | `--channel <ch>`, `--format json\|markdown`, `--site <name>` |
| `kokumi link archive` | `<channel>/<slug>` | `--site <name>`, `--dry-run`, `--idempotency-key <key>` |

## Worker HTTP Surface (`src/`)

- **Public Beacon & Page Endpoints:**
  - `GET /visit.js` - serves collector script (`Cache-Control: public, max-age=3600`).
  - `POST /api/hit` - records `Viewed` (`visits`, `views`, `geo_hits`, optional `posts`, optional `_k`/5-field `campaign_hits`).
  - `POST /api/engaged` - updates `visible_ms` and `deepest_scroll` on `views`.
  - `POST /api/events` - records component interaction events (`component_events`).
  - `POST /api/lead` - contact lead intake (`leads`).
  - `GET /go/:channel/:slug` - edge 302 redirector (`Cache-Control: no-store, private`, `X-Robots-Tag: noindex`), falls through to `ASSETS` when unmatched.
- **Authenticated Read API (`TokenScope::Read` via `Authorization: Bearer <token>`):**
  - `GET /api/v1/counts?days=<1..90>`
  - `GET /api/v1/citations?days=<1..90>&limit=<1..200>&state=<state>&meta=1`
  - `GET /api/v1/campaigns?days=<1..90>&limit=<1..200>&channel=<ch>&campaign=<c>`
  - `GET /api/v1/hits`, `GET /api/v1/internal`, `GET /api/v1/views`, `GET /api/v1/links`, `GET /api/v1/components`, `GET /api/v1/tools`, `GET /api/v1/geo`, `GET /api/v1/goals`, `GET /api/v1/posts`, `GET /api/v1/privacy`, `GET /api/v1/health`.
- **Authenticated Write API (`TokenScope::Write` + `Idempotency-Key` header):**
  - `POST /api/v1/goals`
  - `POST /api/v1/import`
  - `POST /api/v1/campaigns`

## Page Script (`visit.js`) Meta Tags

Optional `<meta name="kokumi:*">` elements in HTML `<head>`:
- `kokumi:label` - `post`, `product`, or `offer`
- `kokumi:publishedAt` (legacy fallback `kokumi:published`) - ISO timestamp for Day 1 / 7 / 30 scorecard anchoring
- `kokumi:title` - page title stored on `posts`
