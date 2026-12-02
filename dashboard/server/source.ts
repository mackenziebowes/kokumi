import { boardFromCounts, rangeDays, type Board, type Counts } from "../src/lib/aggregate.ts"
import type { CampaignsReport } from "../src/lib/campaigns.ts"
import type { CitationsReport } from "../src/lib/citations.ts"
import {
  loaded,
  parseApiPosts,
  parseHealth,
  parsePrivacy,
  unavailable,
  type HealthReport,
  type PrivacyReport,
} from "../src/lib/feeds.ts"
import type { Post } from "../src/lib/post.ts"
import { campaignsFeed, citationsFeed, feed, HttpError, reason } from "./source-feeds.ts"

export type FetchLike = (
  url: string,
  init: { headers: { authorization: string }; redirect: "error" },
) => Promise<Response>

// Thrown when the operator's configuration, not the collector, is the problem.
export class SetupError extends Error {}

// The read token is an environment secret named KOKUMI_READ_TOKEN.
// It is sent only on these server-side requests. Callers must not put it on a response.
export async function boardForRequest(options: {
  requestedDays: number
  now: Date
  site: string
  token?: string
  origin?: string
  timeZone?: string
  forceFixture: boolean
  fixture: Counts
  posts?: Post[]
  fixtureHealth?: HealthReport
  fixturePrivacy?: PrivacyReport
  fixtureCitations?: CitationsReport
  fixtureCampaigns?: CampaignsReport
  fetchImpl?: FetchLike
}): Promise<Board> {
  const days = rangeDays(options.requestedDays)
  const token = options.token?.trim() ?? ""
  const base = { requestedDays: days, now: options.now, site: options.site, timeZone: options.timeZone }
  if (options.forceFixture || token === "") {
    return boardFromCounts(options.fixture, {
      ...base,
      source: "fixture",
      posts: options.posts ?? [],
      health: options.fixtureHealth ? loaded(options.fixtureHealth) : unavailable("No health fixture is bundled"),
      privacy: options.fixturePrivacy ? loaded(options.fixturePrivacy) : unavailable("No privacy fixture is bundled"),
      citations: options.fixtureCitations ? loaded(options.fixtureCitations) : unavailable("No citations fixture is bundled"),
      campaigns: options.fixtureCampaigns
        ? { status: "loaded", data: options.fixtureCampaigns }
        : { status: "unavailable", reason: "No campaigns fixture is bundled" },
    })
  }

  const origin = options.origin?.trim().replace(/\/$/, "") ?? ""
  if (!origin) {
    throw new SetupError(
      "KOKUMI_ORIGIN is not set. Set it to your collector's origin, such as https://www.example.com, in wrangler.jsonc vars or your shell.",
    )
  }
  const fetchImpl = options.fetchImpl ?? fetch
  const get = async (path: string): Promise<unknown> => {
    const response = await fetchImpl(`${origin}${path}`, {
      headers: { authorization: `Bearer ${token}` },
      redirect: "error",
    })
    if (!response.ok) throw new HttpError(response.status, `${path.split("?")[0]} returned ${response.status}`)
    return response.json()
  }

  const [countsResult, postsResult, healthResult, privacyResult, citationsResult, campaignsResult] = await Promise.allSettled([
    get(`/api/v1/counts?days=${days}`),
    get("/api/v1/posts"),
    get("/api/v1/health"),
    get("/api/v1/privacy"),
    get(`/api/v1/citations?days=${days}&meta=1`),
    get(`/api/v1/campaigns?days=${days}`),
  ])
  if (countsResult.status === "rejected") throw new Error(`Kokumi counts failed: ${reason(countsResult.reason)}`)
  const counts = countsResult.value as Counts
  if (!counts || !Array.isArray(counts.edge) || !Array.isArray(counts.beacon) || !Array.isArray(counts.beacon_by_day)) {
    throw new Error("Kokumi counts is missing edge, beacon or beacon_by_day")
  }

  const notes: string[] = []
  let posts: Post[] = []
  try {
    if (postsResult.status === "rejected") throw postsResult.reason
    const parsed = parseApiPosts(postsResult.value)
    posts = parsed.posts
    if (parsed.skipped) notes.push(`${parsed.skipped} post records had no path or a label other than post, product or offer, so they are left out.`)
    if (parsed.truncated) notes.push("/api/v1/posts stops at 500 records, so older posts are left out.")
  } catch (error) {
    notes.push(`Posts did not load (${reason(error)}). The post table is hidden.`)
  }
  const health = feed(healthResult, parseHealth, "Health", notes)
  const privacy = feed(privacyResult, parsePrivacy, "Privacy", notes)
  const citations = citationsFeed(citationsResult, notes)
  const campaigns = campaignsFeed(campaignsResult, notes)

  const board = boardFromCounts(counts, { ...base, source: "live", posts, health, privacy, citations, campaigns })
  return { ...board, notes: [...board.notes, ...notes] }
}
