import { agentLedger, type AgentLedger } from "./agent-ledger.ts"
import { breakdown } from "./breakdown.ts"
import type { CampaignsFeed } from "./campaigns.ts"
import type { CitationsFeed } from "./citations.ts"
import { daySeries } from "./day-series.ts"
import { unavailable, type Feed, type HealthReport, type PrivacyReport } from "./feeds.ts"
import { addDays, formatDay, formatRange, zonedDay } from "./format.ts"
import { scorePosts, type Post, type PostScore } from "./post.ts"

import type { BeaconDayRow, Counts } from "./counts.ts"

export type { BeaconDayRow, BeaconRow, Counts, EdgeRow } from "./counts.ts"

export type PageRow = {
  path: string
  people: number
  agents: number
  browser: number
  unrecognised: number
  twin: number
}

export type SourceRow = {
  name: string
  people: number
  edge: number
}

export type AgentRow = {
  operator: string
  product: string
  status: "verified" | "claimed"
  n: number
}

export type DayPoint = {
  day: string
  people: number
  direct: number
  referred: number
}

export type Board = {
  source: "fixture" | "live"
  site: string
  requestedDays: number
  payloadFrom: string
  payloadTo: string
  seriesFrom: string
  seriesTo: string
  totalsMatchSeries: boolean
  shortfall: boolean
  notes: string[]
  people: number
  medianPeople: number
  latestComplete: { day: string; people: number } | null
  latestPartial: { day: string; people: number } | null
  agents: { verified: number; claimed: number; total: number }
  series: DayPoint[]
  pages: PageRow[]
  referrers: SourceRow[]
  tags: SourceRow[]
  agentProducts: AgentRow[]
  agentLedger: AgentLedger
  beaconByDay: BeaconDayRow[]
  posts: PostScore[]
  health: Feed<HealthReport>
  privacy: Feed<PrivacyReport>
  citations: CitationsFeed
  campaigns: CampaignsFeed
  timeZone: string
}

export const RANGE_DAYS = [7, 14, 28] as const
export type RangeDays = (typeof RANGE_DAYS)[number]

export function rangeDays(value: number): RangeDays {
  return (RANGE_DAYS as readonly number[]).includes(value) ? (value as RangeDays) : 14
}

export function boardFromCounts(
  counts: Counts,
  options: {
    requestedDays: number
    now: Date
    source: "fixture" | "live"
    site: string
    posts?: Post[]
    health?: Feed<HealthReport>
    privacy?: Feed<PrivacyReport>
    citations?: CitationsFeed
    campaigns?: CampaignsFeed
    timeZone?: string
  },
): Board {
  const timeZone = options.timeZone ?? "UTC"
  const requestedDays = rangeDays(options.requestedDays)
  const daysInPayload = counts.beacon_by_day.map((row) => row.day).filter(Boolean).sort()
  const payloadFrom = counts.from || daysInPayload[0] || zonedDay(options.now, timeZone)
  const payloadTo = daysInPayload.at(-1) || payloadFrom
  const askedFrom = addDays(payloadTo, -(requestedDays - 1))
  const seriesFrom = askedFrom > payloadFrom ? askedFrom : payloadFrom
  const seriesTo = payloadTo
  const totalsMatchSeries = seriesFrom === payloadFrom
  const shortfall = askedFrom < payloadFrom
  const today = zonedDay(options.now, timeZone)
  const { series, people, medianPeople, latestCompletePoint, partialPoint } = daySeries(
    counts.beacon_by_day,
    seriesFrom,
    seriesTo,
    today,
  )
  const { agents, pages, referrers, tags, agentProducts } = breakdown(counts)
  const posts = scorePosts(options.posts ?? [], counts, medianPeople, timeZone)

  const notes: string[] = []
  if (!totalsMatchSeries) {
    notes.push(
      `People follow the day switch, ${formatRange(seriesFrom, seriesTo)}. Agents, pages and sources stay on ${formatRange(payloadFrom, payloadTo)}. /counts keeps no day on those rows.`,
    )
  }
  if (shortfall) {
    notes.push(`Asked for ${requestedDays} days. This response starts ${formatDay(payloadFrom)}.`)
  }
  if (partialPoint) {
    notes.push(`${formatDay(partialPoint.day)} is still in progress, so it is left out of the median.`)
  }

  return {
    source: options.source,
    site: options.site,
    requestedDays,
    payloadFrom,
    payloadTo,
    seriesFrom,
    seriesTo,
    totalsMatchSeries,
    shortfall,
    notes,
    people,
    medianPeople,
    latestComplete: latestCompletePoint
      ? { day: latestCompletePoint.day, people: latestCompletePoint.people }
      : null,
    latestPartial: partialPoint ? { day: partialPoint.day, people: partialPoint.people } : null,
    agents,
    series,
    pages,
    referrers,
    tags,
    agentProducts,
    agentLedger: agentLedger(counts.edge),
    beaconByDay: counts.beacon_by_day.filter((r) => r.day >= seriesFrom && r.day <= seriesTo),
    posts,
    health: options.health ?? unavailable("Health was not requested"),
    privacy: options.privacy ?? unavailable("Privacy was not requested"),
    citations: options.citations ?? unavailable("Citations were not requested"),
    campaigns: options.campaigns ?? { status: "unavailable", reason: "Campaigns were not requested" },
    timeZone,
  }
}
