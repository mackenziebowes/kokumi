# Kokumi dashboard

One site, one page. Stat cards, an area chart and a data table, taken from the shadcn/ui `dashboard-01` block and filled with `/api/v1/counts`.

The browser talks only to `GET /api/board` on this app. That route reads the counts API, or the local fixture, and returns totals. The bearer token never goes to the page.

## Run locally against the fixture

```bash
cd dashboard
bun install
bun run dev
```

Open http://localhost:5173. No token is required. The dev server reads `fixtures/counts14.json`, a real 14-day `/counts` response from mackenziebowes.com (pulled 30 Nov 2026). The header says **Fixture**.

Posts on this page come from `fixtures/posts.json`, a stand-in for the optional fields the page beacon accepts (`label`, `publishedAt`, and `title` when the page sends one). See `notes/post.md`. The file was not scraped. `/research/beacon-health` is in the post list and has no rows in `counts14.json`, so the list is the records, including a path with zero views. The page joins each path onto `beacon_by_day`: day 1 is the Vancouver publish day, day 7 is six days later, day 30 is twenty-nine days later. The number is beacon people that day, compared with the site median of full days. A day outside this payload is marked outside. This spike does not deploy, and it does not write posts.

`bun run test` checks the aggregation against the counts file, including that a live fetch would send the token and that the board JSON does not contain it, and that the post list still contains the path with zero views.

`bun run build && bun run preview` serves the built page with the same `/api/board` route.

## Live counts

Set these on the server process, not in the page:

| Name | Role |
| --- | --- |
| `KOKUMI_READ_TOKEN` | The site read token. Same secret as the collector's `READ_TOKEN`. |
| `KOKUMI_ORIGIN` | Site origin. Default `https://www.mackenziebowes.com`. |
| `KOKUMI_SITE` | Label in the sidebar. Default `mackenziebowes.com`. |
| `KOKUMI_USE_FIXTURE` | Set to `1` to keep the fixture even when the token is present. |

With `KOKUMI_READ_TOKEN` set, `/api/board?days=7|14|28` calls `GET {origin}/api/v1/counts?days=N` and sends `Authorization: Bearer <token>`. The token is read in `server/load.ts` (Vite) and `worker/index.ts` (the Worker below). A missing token stays on the fixture.

## Separate Worker, not deployed

`worker/index.ts` is a second Worker, not a change to the collector. `wrangler.jsonc` serves the built page and runs the Worker first for `/api/*`.

Secret, not a var:

```bash
npx wrangler secret put KOKUMI_READ_TOKEN
```

This spike does not deploy that Worker, and it does not change collection or the existing read routes.

## What the page shows

- **People** and the area chart come from `beacon_by_day`. The dashed line is the median of full Vancouver days. The latest day, when it is still today, is left out of the median.
- **Latest full day** uses a meter from UI SDK (`@ui-sdk/react/meter`). The tick is the median. The scale tops out at twice the median, or the day itself when the day is higher.
- **Agents**, **pages**, **referring hosts**, **tags** come from `edge` and `beacon`. Those rows have no day.
- **Posts** are the records in `fixtures/posts.json`. Day 1, day 7 and day 30 join the record's path onto `beacon_by_day` and compare with the site median. The pages table stays the paths that had counts.
- **7 / 14 / 28** is the shadcn toggle from the block. On a fixture payload, only the people series can follow it. Agent, page and source totals stay on the whole response, and the page says so. A live token refetches `?days=`, so those totals match the window, but there is still no agent-per-day line.

## Spike notes

This was one sitting, about half an hour on the clock, from reading the Jobs To Be Done report and the collector to a page running on the fixture. The shadcn block is why it was that short.

**What was easy.** `shadcn init` and `shadcn add dashboard-01` produced the shell in one step: sidebar, four stat cards, the interactive area chart, and a TanStack table with sorting, filtering, column visibility and pagination. The Nova preset is already near-black on white at OKLCH chroma 0, so the theme was a small nudge (background `oklch(0.985 0 0)`, chart ink darkened so the area reads). Putting `beacon_by_day` into the chart, and page rows into the table, was ordinary wiring. The 7/14/28 control did not need UI SDK. The block's toggle group was enough.

**What was not the fast path.** The block's data table is a documents demo (drag to reorder, reviewers, targets). Those columns do not exist on a counts row, so the table was rebuilt on the same TanStack pieces rather than reused cell for cell. UI SDK was only needed for the vs-median meter. It installed and rendered, and its API is still beta.

**API gaps that bit.**

- **Safe access.** There is still one bearer token and no CORS on the collector. The dashboard holds `KOKUMI_READ_TOKEN` on the server. That part is done for this spike, and it is new code beside the collector, not a change to it.
- **Summed series.** This is the one that shaped the page. `/counts` keeps a day only on `beacon_by_day`. People per day are real. Agents, edge browsers, pages and referrers are period totals. The day switch cannot re-slice them from one payload, which is why 7 days changes the chart and not the agent card. A live refetch of `?days=` re-sums the period, and still does not draw agents per day. A `/api/v1/series` route on the collector would fix that. It was left out on purpose: it needs D1, this fixture cannot feed it, and an untested query does not belong on the collection Worker for a UI spike. The aggregate lives in `src/lib/aggregate.ts` instead.
- **Per page summaries.** Read time and scroll are only on raw `/views` rows, which carry IPs and must not reach the browser. The table has people, agents, browser, unrecognised and the markdown twin. Not time, not scroll.
- **What a post is.** A record in `fixtures/posts.json`: path, title, publish time, one label. See `notes/post.md`.
- **What moved.** The median is computed here from the people series. Nothing in the API compares to a previous period, so referring sites are a count, not a "new host" badge. 25 Nov (22 people) and 28 Nov (344) are visible on the chart and are not flagged by a route.
- **More than one site.** One origin, one token, one label.
- **Search data.** Not in Kokumi. Not on this page.
