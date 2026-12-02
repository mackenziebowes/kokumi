import { expect, test } from "bun:test"

import type { Counts } from "../src/lib/aggregate.ts"
import { parseCampaigns } from "../src/lib/campaigns.ts"
import { parseCitations } from "../src/lib/citations.ts"
import { parseHealth, parsePrivacy } from "../src/lib/feeds.ts"
import { boardForRequest, SetupError, type FetchLike } from "./source.ts"

const now = new Date("2026-11-30T18:00:00.000Z")
const TOKEN = "secret-token-value"
const r = (name: string) => Bun.file(new URL(`../fixtures/${name}`, import.meta.url)).json()
const [counts, health, privacy, citations, campaigns] = await Promise.all([
  r("counts14.json") as Promise<Counts>, r("health.json"), r("privacy.json"), r("citations.json"), r("campaigns.json"),
])
const apiPosts = {
  posts: [
    { path: "/research/beacon-health", title: "Beacon health", published_at: "2026-11-22T17:00:00.000Z", label: "post" },
    { path: "/undated", title: null, published_at: null, label: "offer" },
    { path: "no-slash", title: "Bad", published_at: null, label: "post" },
  ],
  truncated: false,
}

function collector(fail: string[] = []): { calls: string[]; fetchImpl: FetchLike } {
  const calls: string[] = []
  const bodies: Record<string, unknown> = {
    "/api/v1/counts": counts, "/api/v1/posts": apiPosts, "/api/v1/health": health,
    "/api/v1/privacy": privacy, "/api/v1/citations": citations, "/api/v1/campaigns": campaigns,
  }
  return {
    calls,
    fetchImpl: async (url, init) => {
      const path = new URL(url).pathname
      calls.push(`${path} ${init.headers.authorization}`)
      if (fail.includes(path)) return new Response("down", { status: 503 })
      return new Response(JSON.stringify(bodies[path]), { status: 200 })
    },
  }
}

const live = (fetchImpl: FetchLike, origin = "https://example.test") =>
  boardForRequest({ requestedDays: 14, now, site: "example.test", token: TOKEN, origin, forceFixture: false, fixture: counts, fetchImpl })

test("live mode asks all six read routes with the bearer token", async () => {
  const { calls, fetchImpl } = collector()
  const board = await live(fetchImpl)
  const routes = ["/api/v1/campaigns", "/api/v1/citations", "/api/v1/counts", "/api/v1/health", "/api/v1/posts", "/api/v1/privacy"]
  expect(calls.sort()).toEqual(routes.map((p) => `${p} Bearer ${TOKEN}`))
  expect(board.source).toBe("live")
  expect(board.health.state).toBe("loaded")
  expect(board.privacy.state).toBe("loaded")
  expect(board.citations).toEqual({ state: "loaded", data: parseCitations(citations) })
  expect(board.campaigns).toEqual({ status: "loaded", data: parseCampaigns(campaigns) })
})

test("published_at becomes publishedAt, null titles fall back to the path, bad rows are counted", async () => {
  const board = await live(collector().fetchImpl)
  expect(board.posts.map((p) => [p.path, p.title, p.publishedAt])).toEqual([
    ["/research/beacon-health", "Beacon health", "2026-11-22T17:00:00.000Z"],
    ["/undated", "/undated", ""],
  ])
  expect(board.posts[1]?.publish).toEqual({ state: "undated" })
  expect(board.notes.join(" ")).toContain("1 post records had no path")
})

test("posts, health and privacy failures leave notes while counts still render", async () => {
  const board = await live(collector(["/api/v1/posts", "/api/v1/health", "/api/v1/privacy"]).fetchImpl)
  expect(board.people).toBeGreaterThan(0)
  expect(board.posts).toEqual([])
  expect(board.health).toEqual({ state: "unavailable", reason: "/api/v1/health returned 503" })
  expect(board.privacy.state).toBe("unavailable")
  const notes = board.notes.join(" ")
  expect(notes).toContain("Posts did not load (/api/v1/posts returned 503)")
  expect(notes).toContain("Health did not load")
  expect(notes).toContain("Privacy did not load")
})

test("a counts failure fails the board", async () => {
  await expect(live(collector(["/api/v1/counts"]).fetchImpl)).rejects.toThrow("/api/v1/counts returned 503")
})

test("live mode with no origin is a setup error and calls nothing", async () => {
  const { calls, fetchImpl } = collector()
  await expect(live(fetchImpl, "  ")).rejects.toBeInstanceOf(SetupError)
  expect(calls).toEqual([])
})

test("fixture mode serves bundled health and privacy without calling out", async () => {
  const { calls, fetchImpl } = collector()
  const board = await boardForRequest({
    requestedDays: 14, now, site: "example.test", token: TOKEN, origin: "https://example.test", forceFixture: true,
    fixture: counts, fixtureHealth: parseHealth(health), fixturePrivacy: parsePrivacy(privacy), fetchImpl,
  })
  expect(calls).toEqual([])
  expect(board.source).toBe("fixture")
  expect(board.health.state).toBe("loaded")
  expect(board.privacy.state === "loaded" && board.privacy.data.config.raw_ip_opt_in).toBe(false)
})

test("the token never reaches board JSON", async () => {
  for (const fail of [[], ["/api/v1/posts", "/api/v1/health", "/api/v1/privacy"]]) {
    expect(JSON.stringify(await live(collector(fail).fetchImpl))).not.toContain(TOKEN)
  }
})
