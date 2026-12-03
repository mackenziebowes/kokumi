# Kokumi

Counts visits to pages, markdown twins and `llms.txt` at Cloudflare's edge, so agents count as visitors, then serves the static site. Rust on Cloudflare Workers (workers-rs) plus D1. MIT.

## Quickstart (with an AI agent or terminal)

1. Build the CLI with the embedded Worker bundle (`worker-build --release && KOKUMI_REQUIRE_EMBEDDED_WORKER=1 cargo build --manifest-path cli/Cargo.toml --release`) or install a release `kokumi` binary.
2. Hand your AI assistant the onboarding runbook: `kokumi describe --format onboarding-skill`.
3. In your site repository, follow `kokumi onboard`: run `kokumi deploy --init-config` to create `kokumi/wrangler.jsonc`, create D1 (`bunx wrangler d1 create <db>`), set `VISITOR_SALT` + `READ_TOKEN` (or `api_tokens`), run `kokumi deploy --apply-schema`, save your Worker URL with `kokumi init`, paste `kokumi snippet`, verify with `kokumi verify`, and finish with `kokumi handover`.

## Worker & API notes

Slice 1 stores per day, path, `?ref=` tag, referrer host and who asked (person / verified agent / claimed agent / unconfirmed browser / unrecognised). It stores no IP, no user-agent text, no cookie and no id. Reader views (`views`, from the page beacon) are different: each keeps the visitor's IP, a salted visitor key (SHA-256 of salt, IP and user agent), country, region, city and network, and the device class, so a reader can be counted once and later forgotten (`pagebook forget-reader`). An agent is verified by its IP being in the operator's published list (`ranges/`, see `ranges/SOURCES.md`), never by ASN.

Internal clicks (#4286): a counted page request whose Referer is another page of the same site (with or without www.) also adds one to `internal_hits` for that day, the page and the page it came from. The source is a path on our own site: no host, no query, no fragment, at most 200 characters; nothing about the person. Referers from other sites are still host only, and an agent or a browser that sends no Referer adds nothing. `GET /api/v1/internal?days=N` (read token) returns the rows, `truncated` says when the 50,000-row cap cut them. A deploy needs the new table first: `wrangler d1 execute <database> --remote --file schema.sql` (every statement is `IF NOT EXISTS`).

- `GET /api/v1/counts?days=7` and `GET /api/v1/hits?limit=100`, with `Authorization: Bearer <READ_TOKEN>`.
- `GET /api/v1/views?day=YYYY-MM-DD` (or `?days=N`) answers `truncated: true` when it hit its 5,000-row cap. `GET /api/v1/links?day=YYYY-MM-DD` (#4322) gives each view's seen and clicked events on links to this site's pages, one row per view, component and area, from `component_events`; nothing new is collected.
- Tools (#2117): `POST /api/php-check` is passed to the `php-check` Worker over the service binding `PHP_CHECK` (src/tool.rs lists the routes). Kokumi rate-limits it per IP (binding `TOOL_LIMIT`), writes one `tool_events` row from the tool's `x-tool-outcome` header (day, tool, the typed public site name, outcome, verdict, Turnstile result, who called, visitor key, country; no IP), and strips the header. The answer returns even if the write fails. `GET /api/v1/tools?days=7&tool=` reads them, with the site names found below the fix.
- `POST /api/hit`: the page beacon (same contract as the old `visits.ts`); a person is counted here. Since 2026-11-28 (meduri-pentri) it may carry `device`, `phone` or `desktop`, which the page script takes from `matchMedia('(hover:hover) and (pointer:fine)')` (desktop when it matches); `views.device` keeps it, NULL when the script sends none or anything else. That coarse class is all that is kept about the device. A database made before then needs `wrangler d1 execute <database> --remote --file migrations/2026-11-28-views-device.sql` once, before the deploy. The same body may carry `label` (`post`, `product` or `offer`), `publishedAt` (the time the page sends) and `title`. When `label` or `publishedAt` is present, the beacon upserts one `posts` row for that path. Neither value is read from the path, and the hit's arrival is not the publish time. A beacon that sends neither leaves the page as a page. The row is not a view and stays when the view count is zero. A database made before this needs `wrangler d1 execute <database> --remote --file migrations/2026-11-30-posts.sql` once.
- Dynamic sites & zero-fork topologies: bind `UPSTREAM` as a Cloudflare Service Binding in `wrangler.jsonc` to proxy unmatched `GET`/`POST` routes to an Astro/Hono/Next.js Worker; or keep the site Worker in front and report edge hits asynchronously to `POST /api/internal/edge-hit` (sidecar) or via `"tail_consumers"` (`tail` export, Workers Paid). Set `CANONICAL_HOST` to skip D1 writes and emit `X-Kokumi-Dry-Run` diagnostics on staging/preview hosts; emit `x-kokumi-goal: <name>` from upstream `POST` handlers or `<meta name="kokumi:event" content="...">` for strict-CSP conversions.
- `cargo run --example verify` shows how requests are classified.
- Preview: `PATH=~/.local/share/rust-official/bin:$PATH wrangler deploy --config wrangler.preview.jsonc`. Schema: `schema.sql`.

## Site

`site/` is the marketing site shell: Astro and React, static output. It does not change collection or the dashboard. From `site/`: `bun install`, then `bun dev` at http://localhost:4321. `bun test` and `bun build` run there too. See `site/README.md`.

## Dashboard

`dashboard/` is a local spike: one site, shadcn/ui, reading `/counts` through a small server so the read token stays out of the browser. See `dashboard/README.md`. Posts on that page are records in `dashboard/fixtures/posts.json` (path, title, publish time, one label), joined to the fixture counts. The type is `notes/post.md`. It is not deployed, and it does not change collection or the read routes.
