import { expect, test } from "bun:test"

import { boardFromCounts, type Counts } from "../src/lib/aggregate.ts"
import { loaded, parseHealth, unavailable, type HealthReport } from "../src/lib/feeds.ts"
import { evaluateHealth, reasonText } from "../src/lib/health-alert.ts"

const read = (name: string) => Bun.file(new URL(`../fixtures/${name}`, import.meta.url)).json()
const counts = (await read("counts14.json")) as Counts
const healthy = parseHealth(await read("health.json"))
const now = new Date("2026-11-30T18:00:00.000Z")
const day = (d: string) => d

const flat = { series: [{ day: "2026-11-20", people: 10, direct: 10, referred: 0 }], medianPeople: 10, latestPartial: null }
const withHealth = (h: HealthReport) => ({ ...flat, health: loaded(h) })

test("ok when the canary passes, every gauge is ok and no full day drops", () => {
  expect(evaluateHealth(withHealth(healthy))).toEqual({ state: "ok", checked: 5, topPct: 2 })
})

test("canary_fail is an alert and names the failing vector", () => {
  const h = { ...healthy, canary: { ok: false, checked: 5, failures: ["spoofed_gptbot: expected claimed-agent, got verified-agent"] } }
  const out = evaluateHealth(withHealth(h))
  expect(out.state).toBe("alert")
  if (out.state === "ok") throw new Error("expected reasons")
  expect(out.reasons[0]?.kind).toBe("canary_fail")
  expect(reasonText(out.reasons[0]!, day)).toContain("1 of 5 checks: spoofed_gptbot")
})

test("near_limit from the Worker is a warn, limit_reached is an alert, read from limits.level", () => {
  const gauge = (pct: number, level: "ok" | "near_limit" | "limit_reached") => ({ resource: "d1_writes_today", used: pct * 1000, limit: 100000, pct, level })
  const near = { ...healthy, limits: { ...healthy.limits, level: "near_limit" as const, gauges: [gauge(80, "near_limit")] } }
  const full = { ...healthy, limits: { ...healthy.limits, level: "limit_reached" as const, gauges: [gauge(96, "limit_reached")] } }
  expect(evaluateHealth(withHealth(near))).toEqual({ state: "warn", reasons: [{ kind: "quota", level: "near_limit", resource: "d1_writes_today", pct: 80 }] })
  expect(evaluateHealth(withHealth(full)).state).toBe("alert")
  // The Worker's level wins even when the dashboard would have read the pct differently.
  const trusted = { ...healthy, limits: { ...healthy.limits, gauges: [gauge(90, "ok")] } }
  expect(evaluateHealth(withHealth(trusted)).state).toBe("ok")
})

test("a limit_reached snapshot with dropped writes and no hot gauge still alerts", () => {
  const h = { ...healthy, limits: { ...healthy.limits, level: "limit_reached" as const, dropped_writes: 12, last_drop_reason: "quota_exceeded" } }
  const out = evaluateHealth(withHealth(h))
  expect(out.state).toBe("alert")
  if (out.state === "ok") throw new Error("expected reasons")
  expect(reasonText(out.reasons[0]!, day)).toBe("12 writes dropped since this Worker started (last: quota exceeded).")
})

test("the fixture's 2026-11-25 dip is a completed-day beacon drop", () => {
  const board = boardFromCounts(counts, { requestedDays: 14, now, source: "fixture", site: "x", health: loaded(healthy) })
  const out = evaluateHealth(board)
  expect(out.state).toBe("warn")
  if (out.state === "ok") throw new Error("expected reasons")
  const drop = out.reasons.find((r) => r.kind === "beacon_drop")
  expect(drop?.kind === "beacon_drop" && drop.days.map((d) => d.day)).toEqual(["2026-11-25"])
})

test("today's partial day is never a drop", () => {
  const partial = { ...flat, series: [...flat.series, { day: "2026-11-21", people: 1, direct: 1, referred: 0 }], latestPartial: { day: "2026-11-21", people: 1 } }
  expect(evaluateHealth({ ...partial, health: loaded(healthy) }).state).toBe("ok")
})

test("unloaded health is a warn, not silence", () => {
  const out = evaluateHealth({ ...flat, health: unavailable("/api/v1/health returned 503") })
  expect(out).toEqual({ state: "warn", reasons: [{ kind: "health_unavailable", reason: "/api/v1/health returned 503" }] })
})
