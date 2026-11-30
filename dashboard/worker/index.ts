import fixture from "../fixtures/counts14.json" with { type: "json" }
import postsFixture from "../fixtures/posts.json" with { type: "json" }

import type { Counts } from "../src/lib/aggregate.ts"
import { parsePosts } from "../src/lib/post.ts"
import { boardForRequest } from "../server/source.ts"

const posts = parsePosts(postsFixture)

// Separate Worker for the dashboard. Not part of the collector, and not deployed by this spike.
// Secret: KOKUMI_READ_TOKEN (wrangler secret put KOKUMI_READ_TOKEN).
// Vars: KOKUMI_ORIGIN, KOKUMI_SITE. Set KOKUMI_USE_FIXTURE=1 to ignore the secret and serve the fixture.
interface AssetBinding {
  fetch(input: Request): Promise<Response>
}

export interface DashboardEnv {
  KOKUMI_READ_TOKEN?: string
  KOKUMI_ORIGIN?: string
  KOKUMI_SITE?: string
  KOKUMI_USE_FIXTURE?: string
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
      site: env.KOKUMI_SITE || "mackenziebowes.com",
      token: env.KOKUMI_READ_TOKEN,
      origin: env.KOKUMI_ORIGIN,
      forceFixture: env.KOKUMI_USE_FIXTURE === "1" || !env.KOKUMI_READ_TOKEN?.trim(),
      fixture: fixture as Counts,
      posts,
    })
    return Response.json(board, { headers: { "cache-control": "no-store" } })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Board request failed"
    return Response.json({ error: message }, { status: 502 })
  }
}
