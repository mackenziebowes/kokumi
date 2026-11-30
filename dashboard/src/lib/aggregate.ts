import {
  addDays,
  eachDay,
  formatDay,
  formatRange,
  median,
  vancouverDay,
} from "./format.ts"

export type EdgeRow = {
  path: string
  kind: string
  ref: string
  referrer_host: string
  audience: string
  operator: string
  product: string
  n: number
}

export type BeaconRow = {
  path: string
  ref: string
  referrer_host: string
  n: number
}

export type BeaconDayRow = BeaconRow & { day: string }

export type Counts = {
  from?: string
  note?: string
  edge: EdgeRow[]
  beacon: BeaconRow[]
  beacon_by_day: BeaconDayRow[]
}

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
}

export const RANGE_DAYS = [7, 14, 28] as const
export type RangeDays = (typeof RANGE_DAYS)[number]

export function rangeDays(value: number): RangeDays {
  return (RANGE_DAYS as readonly number[]).includes(value) ? (value as RangeDays) : 14
}

function num(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

function isAgent(audience: string): boolean {
  return audience.includes("agent")
}

function add(map: Map<string, number>, key: string, n: number) {
  if (!key) return
  map.set(key, (map.get(key) ?? 0) + n)
}

export function boardFromCounts(
  counts: Counts,
  options: {
    requestedDays: number
    now: Date
    source: "fixture" | "live"
    site: string
  },
): Board {
  const requestedDays = rangeDays(options.requestedDays)
  const daysInPayload = counts.beacon_by_day.map((row) => row.day).filter(Boolean).sort()
  const payloadFrom = counts.from || daysInPayload[0] || vancouverDay(options.now)
  const payloadTo = daysInPayload.at(-1) || payloadFrom
  const askedFrom = addDays(payloadTo, -(requestedDays - 1))
  const seriesFrom = askedFrom > payloadFrom ? askedFrom : payloadFrom
  const seriesTo = payloadTo
  const totalsMatchSeries = seriesFrom === payloadFrom
  const shortfall = askedFrom < payloadFrom
  const today = vancouverDay(options.now)

  const byDay = new Map<string, DayPoint>()
  for (const day of eachDay(seriesFrom, seriesTo)) {
    byDay.set(day, { day, people: 0, direct: 0, referred: 0 })
  }
  for (const row of counts.beacon_by_day) {
    if (row.day < seriesFrom || row.day > seriesTo) continue
    const point = byDay.get(row.day) ?? { day: row.day, people: 0, direct: 0, referred: 0 }
    const n = num(row.n)
    point.people += n
    if (row.referrer_host || row.ref) point.referred += n
    else point.direct += n
    byDay.set(row.day, point)
  }
  const series = [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day))
  const people = series.reduce((sum, point) => sum + point.people, 0)

  const complete = series.filter((point) => point.day !== today)
  const partialPoint = series.find((point) => point.day === today) ?? null
  const medianPeople = median(complete.map((point) => point.people))
  const latestCompletePoint = complete.at(-1) ?? null

  const agents = { verified: 0, claimed: 0, total: 0 }
  const peopleByPath = new Map<string, number>()
  const agentsByPath = new Map<string, number>()
  const browserByPath = new Map<string, number>()
  const otherByPath = new Map<string, number>()
  const twinByPath = new Map<string, number>()
  const peopleByHost = new Map<string, number>()
  const edgeByHost = new Map<string, number>()
  const peopleByTag = new Map<string, number>()
  const edgeByTag = new Map<string, number>()
  const agentMap = new Map<string, AgentRow>()

  for (const row of counts.beacon) {
    const n = num(row.n)
    add(peopleByPath, row.path, n)
    add(peopleByHost, row.referrer_host, n)
    add(peopleByTag, row.ref, n)
  }
  for (const row of counts.edge) {
    const n = num(row.n)
    const audience = row.audience ?? ""
    if (audience === "verified-agent") agents.verified += n
    else if (audience === "claimed-agent") agents.claimed += n
    if (isAgent(audience)) {
      agents.total += n
      const status: AgentRow["status"] = audience === "claimed-agent" ? "claimed" : "verified"
      const operator = row.operator || "Unknown"
      const product = row.product || "Unknown"
      const key = `${status}\u0000${operator}\u0000${product}`
      const current = agentMap.get(key) ?? { operator, product, status, n: 0 }
      current.n += n
      agentMap.set(key, current)
    }
    if (row.kind === "twin" || row.path.endsWith(".md")) {
      const page = row.path.endsWith(".md") ? row.path.slice(0, -3) : row.path
      add(twinByPath, page, n)
    } else if (row.kind === "page") {
      if (isAgent(audience)) add(agentsByPath, row.path, n)
      else if (audience === "unconfirmed-browser") add(browserByPath, row.path, n)
      else add(otherByPath, row.path, n)
    }
    add(edgeByHost, row.referrer_host, n)
    add(edgeByTag, row.ref, n)
  }

  const paths = new Set<string>([
    ...peopleByPath.keys(),
    ...agentsByPath.keys(),
    ...browserByPath.keys(),
    ...otherByPath.keys(),
  ])
  const pages = [...paths]
    .map((path) => ({
      path,
      people: peopleByPath.get(path) ?? 0,
      agents: agentsByPath.get(path) ?? 0,
      browser: browserByPath.get(path) ?? 0,
      unrecognised: otherByPath.get(path) ?? 0,
      twin: twinByPath.get(path) ?? 0,
    }))
    .sort((a, b) => b.people - a.people || b.agents - a.agents || a.path.localeCompare(b.path))

  const merge = (peopleMap: Map<string, number>, edgeMap: Map<string, number>): SourceRow[] => {
    const names = new Set([...peopleMap.keys(), ...edgeMap.keys()])
    return [...names]
      .map((name) => ({
        name,
        people: peopleMap.get(name) ?? 0,
        edge: edgeMap.get(name) ?? 0,
      }))
      .sort((a, b) => b.people - a.people || b.edge - a.edge || a.name.localeCompare(b.name))
  }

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
    referrers: merge(peopleByHost, edgeByHost),
    tags: merge(peopleByTag, edgeByTag),
    agentProducts: [...agentMap.values()].sort((a, b) => b.n - a.n || a.operator.localeCompare(b.operator)),
  }
}
