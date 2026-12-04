import type { Board } from "./aggregate.ts"
import type { LimitLevel } from "./feeds.ts"
import { formatCount } from "./format.ts"

// Why the board is not calm. Quota levels come from the Worker's own `limits.level`
// (src/limits.rs: near_limit at 75%, limit_reached at 95%). This file does not re-derive them.
export type HealthReason =
  | { kind: "canary_fail"; failures: string[]; checked: number }
  | { kind: "quota"; level: Exclude<LimitLevel, "ok">; resource: string; pct: number }
  | { kind: "writes_dropped"; level: Exclude<LimitLevel, "ok">; dropped: number; reason: string | null }
  | { kind: "beacon_drop"; days: { day: string; people: number }[]; median: number }
  | { kind: "health_unavailable"; reason: string }

export type HealthAlert =
  | { state: "ok"; checked: number; topPct: number }
  | { state: "warn" | "alert"; reasons: HealthReason[] }

// A completed day at or under half the median full day counts as a drop.
export const BEACON_DROP_SHARE = 0.5

export function beaconDrops(board: Pick<Board, "series" | "medianPeople" | "latestPartial">) {
  if (!(board.medianPeople > 0)) return []
  const partial = board.latestPartial?.day
  return board.series
    .filter((pt) => pt.day !== partial && pt.people <= board.medianPeople * BEACON_DROP_SHARE)
    .map((pt) => ({ day: pt.day, people: pt.people }))
}

export function evaluateHealth(board: Pick<Board, "health" | "series" | "medianPeople" | "latestPartial">): HealthAlert {
  const reasons: HealthReason[] = []
  let alert = false
  let checked = 0
  let topPct = 0

  if (board.health.state === "unavailable") {
    reasons.push({ kind: "health_unavailable", reason: board.health.reason })
  } else {
    const { canary, limits } = board.health.data
    checked = canary.checked
    if (!canary.ok) {
      alert = true
      reasons.push({ kind: "canary_fail", failures: canary.failures, checked: canary.checked })
    }
    for (const g of limits.gauges) {
      topPct = Math.max(topPct, g.pct)
      switch (g.level) {
        case "ok":
          continue
        case "limit_reached":
          alert = true
          break
        case "near_limit":
          break
        default:
          throw new Error(`Unhandled gauge level: ${String(g.level)}`)
      }
      reasons.push({ kind: "quota", level: g.level, resource: g.resource, pct: g.pct })
    }
    if (limits.level !== "ok") {
      if (limits.level === "limit_reached") alert = true
      const gaugeExplains = limits.gauges.some((g) => g.level === limits.level)
      if (limits.dropped_writes > 0 || !gaugeExplains) {
        reasons.push({
          kind: "writes_dropped",
          level: limits.level,
          dropped: limits.dropped_writes,
          reason: limits.last_drop_reason,
        })
      }
    }
  }

  const days = beaconDrops(board)
  if (days.length) reasons.push({ kind: "beacon_drop", days, median: board.medianPeople })

  if (reasons.length === 0) return { state: "ok", checked, topPct }
  return { state: alert ? "alert" : "warn", reasons }
}

const RESOURCE: Record<string, string> = {
  d1_writes_today: "D1 writes today",
  d1_storage_bytes: "D1 storage",
  worker_requests_est: "Worker requests today (estimate)",
}

export function resourceLabel(resource: string): string {
  return RESOURCE[resource] ?? resource
}

export function reasonText(reason: HealthReason, formatDay: (day: string) => string): string {
  switch (reason.kind) {
    case "canary_fail":
      return `Classifier canary failed ${reason.failures.length} of ${reason.checked} checks: ${reason.failures.join("; ")}.`
    case "quota":
      return `${resourceLabel(reason.resource)} is at ${reason.pct}% of the free-plan limit (${reason.level === "limit_reached" ? "limit reached" : "near limit"}).`
    case "writes_dropped":
      return reason.dropped > 0
        ? `${reason.dropped} writes dropped since this Worker started${reason.reason ? ` (last: ${reason.reason.replace(/_/g, " ")})` : ""}.`
        : `The Worker reports ${reason.level === "limit_reached" ? "limit reached" : "near limit"}.`
    case "beacon_drop":
      return `Beacon fell to half the median (${formatCount(reason.median)}) or less on ${reason.days
        .map((d) => `${formatDay(d.day)} (${d.people})`)
        .join(", ")}.`
    case "health_unavailable":
      return `Health did not load (${reason.reason}), so the canary and quotas are unknown.`
    default:
      throw new Error(`Unhandled health reason: ${JSON.stringify(reason)}`)
  }
}
