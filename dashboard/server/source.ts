import { boardFromCounts, rangeDays, type Board, type Counts } from "../src/lib/aggregate.ts"
import type { Post } from "../src/lib/post.ts"

export type FetchLike = (
  url: string,
  init: { headers: { authorization: string }; redirect: "error" },
) => Promise<Response>

// The read token is an environment secret named KOKUMI_READ_TOKEN.
// It is sent only on this server-side request. Callers must not put it on a response.
export async function boardForRequest(options: {
  requestedDays: number
  now: Date
  site: string
  token?: string
  origin?: string
  forceFixture: boolean
  fixture: Counts
  posts?: Post[]
  fetchImpl?: FetchLike
}): Promise<Board> {
  const days = rangeDays(options.requestedDays)
  const token = options.token?.trim() ?? ""
  if (options.forceFixture || token === "") {
    return boardFromCounts(options.fixture, {
      requestedDays: days,
      now: options.now,
      source: "fixture",
      site: options.site,
      posts: options.posts ?? [],
    })
  }

  const origin = (options.origin || "https://www.mackenziebowes.com").replace(/\/$/, "")
  const fetchImpl = options.fetchImpl ?? fetch
  const response = await fetchImpl(`${origin}/api/v1/counts?days=${days}`, {
    headers: { authorization: `Bearer ${token}` },
    redirect: "error",
  })
  if (!response.ok) {
    throw new Error(`Kokumi counts returned ${response.status}`)
  }
  const counts = (await response.json()) as Counts
  if (!counts || !Array.isArray(counts.edge) || !Array.isArray(counts.beacon) || !Array.isArray(counts.beacon_by_day)) {
    throw new Error("Kokumi counts is missing edge, beacon or beacon_by_day")
  }
  return boardFromCounts(counts, {
    requestedDays: days,
    now: options.now,
    source: "live",
    site: options.site,
  })
}
