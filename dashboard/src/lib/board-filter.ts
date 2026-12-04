import { rangeDays, type Board, type DayPoint, type PageRow, type RangeDays, type SourceRow } from "./aggregate.ts"
import type { BeaconDayRow } from "./counts.ts"
import { eachDay, formatDay, formatRange } from "./format.ts"
import { isDetailView, type DetailView } from "./views.ts"

export type BoardFilter =
  | { kind: "none" }
  | { kind: "day"; day: string }
  | { kind: "path"; path: string }
  | { kind: "source"; source: string }

export type ActiveFilter = Exclude<BoardFilter, { kind: "none" }>

export type FilterAction = { type: "toggle"; filter: ActiveFilter } | { type: "reset" }

export const NO_FILTER: BoardFilter = { kind: "none" }

export function filterValue(filter: BoardFilter): string {
  switch (filter.kind) {
    case "day": return filter.day
    case "path": return filter.path
    case "source": return filter.source
    case "none": return ""
    default: throw new Error(`Unhandled filter: ${JSON.stringify(filter)}`)
  }
}

export function sameFilter(a: BoardFilter, b: BoardFilter): boolean {
  return a.kind === b.kind && filterValue(a) === filterValue(b)
}

// Clicking the active slice again clears it.
export function filterReducer(state: BoardFilter, action: FilterAction): BoardFilter {
  if (action.type === "reset") return NO_FILTER
  return sameFilter(state, action.filter) ? NO_FILTER : action.filter
}

export type BoardQuery = { days: RangeDays; view: DetailView; filter: BoardFilter }

export function readQuery(search: string): BoardQuery {
  const q = new URLSearchParams(search)
  const view = q.get("view")
  const day = q.get("day")
  const path = q.get("path")
  const source = q.get("source")
  const filter: BoardFilter = day ? { kind: "day", day } : path ? { kind: "path", path } : source ? { kind: "source", source } : NO_FILTER
  return { days: rangeDays(Number(q.get("days") ?? "14")), view: isDetailView(view) ? view : "pages", filter }
}

export function writeQuery(query: BoardQuery): string {
  const q = new URLSearchParams({ days: String(query.days), view: query.view })
  if (query.filter.kind !== "none") q.set(query.filter.kind, filterValue(query.filter))
  return `?${q.toString()}`
}

export function filterLabel(filter: ActiveFilter): string {
  switch (filter.kind) {
    case "day": return `Day ${formatDay(filter.day)}`
    case "path": return `Page ${filter.path}`
    case "source": return `Source ${filter.source}`
    default: throw new Error(`Unhandled filter: ${JSON.stringify(filter)}`)
  }
}

export type BoardSlice = { series: DayPoint[]; pages: PageRow[]; referrers: SourceRow[]; tags: SourceRow[]; note: string | null }

function n(value: unknown): number {
  const x = typeof value === "number" ? value : Number(value)
  return Number.isFinite(x) ? x : 0
}

function tally(rows: BeaconDayRow[], key: (r: BeaconDayRow) => string): Map<string, number> {
  const out = new Map<string, number>()
  for (const r of rows) {
    const k = key(r)
    if (k) out.set(k, (out.get(k) ?? 0) + n(r.n))
  }
  return out
}

function seriesOf(rows: BeaconDayRow[], from: string, to: string): DayPoint[] {
  const byDay = tally(rows, (r) => r.day)
  const direct = tally(rows.filter((r) => !r.referrer_host && !r.ref), (r) => r.day)
  return eachDay(from, to).map((day) => {
    const people = byDay.get(day) ?? 0
    return { day, people, direct: direct.get(day) ?? 0, referred: people - (direct.get(day) ?? 0) }
  })
}

function sources(rows: SourceRow[], people: Map<string, number>): SourceRow[] {
  return rows.filter((r) => (people.get(r.name) ?? 0) > 0).map((r) => ({ ...r, people: people.get(r.name) ?? 0 })).sort((a, b) => b.people - a.people)
}

// Beacon has day/path/source on one row; /counts does not, so those columns stay whole-range.
export function sliceBoard(board: Board, filter: BoardFilter): BoardSlice {
  const whole = { series: board.series, pages: board.pages, referrers: board.referrers, tags: board.tags }
  if (filter.kind === "none") return { ...whole, note: null }
  const rows = board.beaconByDay.filter((r) =>
    (filter.kind === "day" && r.day === filter.day) || (filter.kind === "path" && r.path === filter.path) || (filter.kind === "source" && (r.referrer_host === filter.source || r.ref === filter.source)))
  const byPath = tally(rows, (r) => r.path)
  const note = `People follow the filter. Agents, Browser, Unrecognised, Twin and Edge stay on ${formatRange(board.payloadFrom, board.payloadTo)}, because /counts keeps no day or source on those rows.`
  return {
    series: filter.kind === "day" ? board.series : seriesOf(rows, board.seriesFrom, board.seriesTo),
    pages:
      filter.kind === "path"
        ? board.pages.filter((p) => p.path === filter.path)
        : board.pages.filter((p) => (byPath.get(p.path) ?? 0) > 0).map((p) => ({ ...p, people: byPath.get(p.path) ?? 0 })).sort((a, b) => b.people - a.people),
    referrers: sources(board.referrers, tally(rows, (r) => r.referrer_host)),
    tags: sources(board.tags, tally(rows, (r) => r.ref)),
    note,
  }
}
