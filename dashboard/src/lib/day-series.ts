import { eachDay, median } from "./format.ts"
import type { BeaconDayRow, DayPoint } from "./aggregate.ts"

function num(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

export function daySeries(rows: BeaconDayRow[], seriesFrom: string, seriesTo: string, today: string) {
  const byDay = new Map<string, DayPoint>()
  for (const day of eachDay(seriesFrom, seriesTo)) {
    byDay.set(day, { day, people: 0, direct: 0, referred: 0 })
  }
  for (const row of rows) {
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
  return { series, people, medianPeople, latestCompletePoint, partialPoint }
}
