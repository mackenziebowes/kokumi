# Troubleshooting Kokumi

Match the exit code, HTTP status, or health flag below before retrying blindly.

## Exit Code Decision Matrix

| Exit | Name | Cause | Immediate Fix |
|---|---|---|---|
| `1` | `error` | Network error, bad Worker JSON, or unexpected 5xx. | Inspect `ErrorEnvelope` on stdout (`message`, `fix`); verify Worker URL in config. |
| `2` | `bad_usage` | Unknown flag, bad date/window, missing required arg. | Copy exact `fix` command from `ErrorEnvelope`, or check `kokumi <cmd> --help`. |
| `3` | `health_alert` | Beacon quiet (`views == 0` with active edge hits) or classifier canary drift (`canary_fail`). | Do **not** present zero human traffic as real decline; diagnose beacon / `ranges/` below. |
| `4` | `auth` | Missing/invalid/expired/revoked token (`401`) or missing `write` scope (`403`). | Check env vars (`KOKUMI_READ_TOKEN`), `api_tokens` table, or `kokumi init` / `kokumi handover`. |
| `5` | `limit` | Cloudflare free-plan limit (`limit_reached`), D1 write failure, or API rate limit (`429`). | Pause non-essential `import`/`verify`/`link` writes; inspect `limits` in `kokumi health`. |

## Specific Failure Modes

### 1. Beacon Outage (`Exit 3`, Edge Hits Normal, `Beacon-Human` Drops to `0`)
- **Symptom:** Edge HTML counts continue normally, while `views` / `visits` drop to zero on completed days (the Nov 25 failure pattern).
- **Checks:**
  1. Inspect live HTML for `<script defer src="/visit.js">` (or `data-endpoint="..."`).
  2. In cross-origin CORS deployments, check `ALLOWED_ORIGINS` on the collector Worker (`wrangler.jsonc`) and look for `OPTIONS /api/hit` `204` + CORS headers.
  3. Run `kokumi verify --dry-run` then `kokumi verify --path /__kokumi_verify`.

### 2. Classifier Canary Drift (`canary_fail` in `kokumi health`)
- **Symptom:** Built-in agent IP/UA canary fails against `ranges/`.
- **Fix:** Refresh IP ranges per `ranges/SOURCES.md`, rebuild/redeploy the Worker (`kokumi deploy`), and re-run `kokumi health`.

### 3. `CORS-only mode: edge AI reads require Cloudflare proxy`
- **Symptom:** `/api/v1/citations` shows `verified_retrieval == 0` while `cited_confirmed > 0` (humans arriving with `?utm_source=chatgpt.com` or `?ref=perplexity`).
- **Cause:** `/visit.js` is running cross-origin via `data-endpoint`, so edge crawler GET requests never pass through the Kokumi Worker.
- **Fix:** Document the honest boundary or route domain HTML/`.md` traffic through the Kokumi Cloudflare Worker proxy, then verify edge hits increment.

### 4. Dashboard Shows Non-Fatal `unsupported` Banner (`404` on `/api/v1/citations` or `/api/v1/campaigns`)
- **Symptom:** Core `counts`/`posts`/`health`/`privacy` cards load cleanly, while Per-Page Citations or Campaigns reports `Worker predates /api/v1/...; redeploy Worker`.
- **Fix:** Apply missing migrations in `migrations/` (`2026-12-02-campaigns.sql` for campaigns) via `bunx wrangler d1 execute kokumi --remote --file ...` and run `kokumi deploy`.

### 5. `403 insufficient_scope` on Write Commands (`link add`, `goal add`, `import`)
- **Symptom:** Exit `4` when calling a write endpoint after `kokumi handover`.
- **Cause:** The read token cannot write. `import` and `link archive` need `write`. Goals, links, and markers need `config` (or `write`).
- **Fix:** `kokumi token add --scope config --label owner` for goals, links, and markers. `kokumi token add --scope write --label import` only for import or archive. Revoke with `kokumi token revoke <id>`. Do not insert hashes by hand.

### 6. `400 bad_request` on `POST /api/v1/campaigns` (`kokumi link add`)
- **Symptom:** Worker rejects `target_path` at creation time.
- **Causes & Fixes:**
  - Open-redirect guard rejected `//evil.com`, `javascript:`, CRLF, or an external domain not in `ALLOWED_ORIGINS`. Use a relative `/path` starting with a single `/` or add the allowed origin to `ALLOWED_ORIGINS` in `wrangler.jsonc`.
  - Channel or slug violated `[a-z0-9_-]{1,40}` (uppercase/spaces/slashes). Use lowercase letters, digits, `-`, and `_`.

### 7. Why Server Logs Show ~10x Higher Numbers Than Kokumi Primary Totals
- **Cause:** Not a bug. Kokumi separates `Beacon-Human` (verified JS execution) from `Unconfirmed-Browser` edge GETs (~10x scraper/headless noise) and separates `IP-Verified-AI` (`ranges/SOURCES.md`) from `Claimed-AI` spoofed user-agents and messaging `LinkPreviewBot` hits (`Slackbot`, `Twitterbot`, `Discordbot`, `WhatsApp`).
