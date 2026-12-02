import fixture from "../fixtures/counts14.json" with { type: "json" }
import campaignsFixture from "../fixtures/campaigns.json" with { type: "json" }
import citationsFixture from "../fixtures/citations.json" with { type: "json" }
import healthFixture from "../fixtures/health.json" with { type: "json" }
import postsFixture from "../fixtures/posts.json" with { type: "json" }
import privacyFixture from "../fixtures/privacy.json" with { type: "json" }

import type { Counts } from "../src/lib/aggregate.ts"
import { parseCampaigns } from "../src/lib/campaigns.ts"
import { parseCitations } from "../src/lib/citations.ts"
import { parseHealth, parsePrivacy } from "../src/lib/feeds.ts"
import { parsePosts } from "../src/lib/post.ts"
import { readConfig, type DashboardVars } from "../server/config.ts"
import { boardForRequest, SetupError } from "../server/source.ts"

const fixtures = {
  fixture: fixture as Counts,
  posts: parsePosts(postsFixture),
  fixtureHealth: parseHealth(healthFixture),
  fixturePrivacy: parsePrivacy(privacyFixture),
  fixtureCitations: parseCitations(citationsFixture),
  fixtureCampaigns: parseCampaigns(campaignsFixture),
}

// Separate Worker for the dashboard. Not part of the collector.
// Secret: KOKUMI_READ_TOKEN (bunx wrangler secret put KOKUMI_READ_TOKEN).
// Vars: KOKUMI_ORIGIN, KOKUMI_SITE, KOKUMI_TIMEZONE (IANA name, default UTC).
// Set KOKUMI_USE_FIXTURE=1 to ignore the secret and serve the fixtures.
interface AssetBinding {
  fetch(input: Request): Promise<Response>
}

export interface DashboardEnv extends DashboardVars {
  ASSETS: AssetBinding
}

export default {
  async fetch(request: Request, env: DashboardEnv): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname === "/api/board") {
      return boardResponse(url, env)
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Not found", { status: 404 })
    }
    return env.ASSETS.fetch(request)
  },
}

async function boardResponse(url: URL, env: DashboardEnv): Promise<Response> {
  try {
    const board = await boardForRequest({
      requestedDays: Number(url.searchParams.get("days") ?? "14"),
      now: new Date(),
      ...readConfig(env),
      ...fixtures,
    })
    return Response.json(board, { headers: { "cache-control": "no-store" } })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Board request failed"
    return Response.json({ error: message }, { status: error instanceof SetupError ? 500 : 502 })
  }
}
