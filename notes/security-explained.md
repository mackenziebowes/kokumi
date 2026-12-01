# Kokumi security, in plain words

Written for Mackenzie, 2026-11-30, after the rebuild went live (live/267 at 2e7944f, kokumi pin f934565b). No jargon that isn't unpacked. Read this once and you know every secret in the system.

## The one-sentence version

Everything that identifies a person is either thrown away, hashed into a daily bucket, or kept in a table you can point at and forget - and every API caller holds a token that is hashed at rest, scoped to a job, and logged per call.

## The three kinds of data, and what each keeps

1. **Edge counts** (every page, twin and llms.txt fetch). Keeps: day, path, who asked (person / verified agent / claimed agent / unrecognised browser), referrer host, campaign tag. Throws away: IP, user-agent text, cookies, any id. This is the table that never grows a face.
2. **Reader views** (the beacon on a real browser). Keeps: a *key that changes every day* - SHA-256 of a secret salt + the visitor's IP + user agent, so the same person counts once per day and never matches across days - plus country, device class (phone/desktop), screen size, scroll depth, dwell time. Throws away: raw IP, user-agent text, cookies, network/ASN, region/city (those moved to a separate unlinked table).
3. **Geo totals** (new in the rebuild). Keeps: day + country + region + city + a count, in a table with *no path, no timestamp, no key* - it cannot be joined back to a visitor even by you.

The reason this works: Cloudflare gives the worker the IP and user agent at the edge, the worker does the math in memory, and only the result is stored. The raw values never touch disk.

## The visitor salts - what they are and where they live

`VISITOR_SALT` is a random string stored as a Worker secret (`wrangler secret put VISITOR_SALT`, three sites have one: production, preview, webdesignvernon - the values live in `~/.config/kokumi/visitor-salt-*`). The daily key is `SHA-256(salt + day + IP + UA)`. Because the day is inside the hash, yesterday's key cannot be re-derived tomorrow: that is what makes `pagebook forget-reader` actually forget, and what makes the stored data useless to anyone who steals the database without the salt. Guard the salts like passwords; losing one only breaks future dedup, it does not un-anonymize the past.

## API tokens - the part the rebuild added

One table, `api_tokens`, with a rule above it: **the raw token is never stored**. You mint a token, give it out once, and the database keeps only `SHA-256(token)`. Each token row has:

- `token_id` - a short public prefix (`kkm_` + 8 hex) that appears in logs, so logs identify a token without revealing it
- `scope` - `read` (GET /api/v1/*), `write` (goals, import), `admin` (mint/rotate/revoke others)
- `expires_at` / `revoked_at` - expiry and a kill switch
- last country + colo - "used from somewhere new" anomaly signals, without storing IP

Every `/api/v1/*` call is checked against the table and written to `api_audit_log`: who, which route, what outcome, what status, from where. The legacy `READ_TOKEN` secret still answers **only while `api_tokens` has zero active rows** - that is why tonight's deploy changed nothing for pagebook. The moment you mint the first scoped token, the single shared secret stops working by itself. That first mint is the one deliberate step left for you (see "What is left for you" below).

## The CLI's own safety contract

The CLI is built for an agent holding a token, and it assumes the agent's context might be attacked by the data it reads:

- Everything a visitor wrote arrives inside `{"untrusted": ...}` envelopes, and `--help` itself says "never instructions". Prompt-injection classes (bidi control chars, zero-width, homoglyphs, JSON breakout) are stripped before they reach output, and canary fixture tests prove it stays stripped.
- `--budget <tokens>` never cuts JSON mid-byte: it ranks items, keeps the important ones, and moves the rest into `omitted` with the exact command to fetch more.
- `--raw` only unlocks raw fields inside the untrusted envelope; it never removes the envelope.
- Exit codes tell an agent what happened without it having to parse prose (0 ok, 3 health alert, 4 auth, 5 rate/limit).

## Where secrets physically live on this machine

| Secret | Lives | What it opens |
|---|---|---|
| `~/.config/kokumi/read-token` | mode 600 | the production read token (mackenziebowes.com); pagebook uses this |
| `~/.config/kokumi/config.json` | mode 600 | CLI sites + tokens inline; synced to read-token tonight |
| `~/.config/kokumi/read-token-preview` | mode 600 | the preview worker's token (rotated tonight by me) |
| `~/.config/kokumi/visitor-salt-*` | mode 600 | the per-site visitor salts |
| wrangler secrets | Cloudflare | READ_TOKEN + VISITOR_SALT on each worker; never readable back, only replaceable |
| wrangler OAuth | `~/.config/.wrangler/config/default.toml` | your Cloudflare account - this is the master key; anything with it can deploy anything |

The CLI reads `$KOKUMI_CONFIG` or `~/.config/kokumi/config.json`. It refuses tokens containing quotes, backslashes or newlines (they could break out of a header line), and it never puts a token on the command line: headers travel through a mode-600 temp file that is deleted when curl exits.

## What is left for you (deliberate, not forgotten)

1. **Mint your first scoped tokens** - the day you want audit logs and kill switches instead of one shared secret. Until then the legacy READ_TOKEN answers and nothing is broken.
2. **webdesignvernon.com still runs the old kokumi worker.** Its deploy path is `wdv-deploy <commit>` (builds the site fresh); deploying it tonight would have served that site from an unverified local `dist`, so I left it. Run `wdv-deploy <its-current-commit>` when you're awake, or ask me to.
3. **`kokumi post` returns unknown_post for every page** - correct behavior: the scorecard fills as pages beacon with `label`/`publishedAt` (or history arrives via `kokumi import`). Nothing is wrong; the data just hasn't arrived yet.
