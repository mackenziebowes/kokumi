import { expect, test } from "bun:test"

import { boardFromCounts, type Counts } from "../src/lib/aggregate.ts"
import { filterReducer, NO_FILTER, readQuery, sliceBoard, writeQuery, type BoardFilter } from "../src/lib/board-filter.ts"

const counts = (await Bun.file(new URL("../fixtures/counts14.json", import.meta.url)).json()) as Counts
const board = boardFromCounts(counts, { requestedDays: 14, now: new Date("2026-11-30T18:00:00.000Z"), source: "fixture", site: "x" })
const sum = (xs: { people: number }[]) => xs.reduce((n, x) => n + x.people, 0)

test("toggle sets a filter, the same toggle clears it, another replaces it, reset clears", () => {
  const day: BoardFilter = { kind: "day", day: "2026-11-25" }
  const path: BoardFilter = { kind: "path", path: "/about" }
  let s = filterReducer(NO_FILTER, { type: "toggle", filter: day })
  expect(s).toEqual(day)
  expect(filterReducer(s, { type: "toggle", filter: { kind: "day", day: "2026-11-25" } })).toEqual(NO_FILTER)
  s = filterReducer(s, { type: "toggle", filter: path })
  expect(s).toEqual(path)
  expect(filterReducer(s, { type: "reset" })).toEqual(NO_FILTER)
})

test("the URL round-trips days, view and one filter, and bad values fall back", () => {
  const q = { days: 28 as const, view: "sources" as const, filter: { kind: "source", source: "google.com" } as const }
  expect(writeQuery(q)).toBe("?days=28&view=sources&source=google.com")
  expect(readQuery(writeQuery(q))).toEqual(q)
  expect(readQuery("?days=9&view=nope")).toEqual({ days: 14, view: "pages", filter: NO_FILTER })
  expect(readQuery("?view=privacy&path=%2Fa%20b").filter).toEqual({ kind: "path", path: "/a b" })
})

test("no filter returns the whole board and no note", () => {
  const slice = sliceBoard(board, NO_FILTER)
  expect(slice.pages).toBe(board.pages)
  expect(slice.note).toBeNull()
})

test("a day filter keeps the series and recounts people per page and source for that day", () => {
  const slice = sliceBoard(board, { kind: "day", day: "2026-11-25" })
  const dip = board.series.find((p) => p.day === "2026-11-25")!
  expect(slice.series).toBe(board.series)
  expect(sum(slice.pages)).toBe(dip.people)
  expect(slice.pages.every((p) => p.people > 0)).toBe(true)
  expect(slice.note).toContain("/counts keeps no day or source")
})

test("a path filter draws that page's own days and its sources", () => {
  const slice = sliceBoard(board, { kind: "path", path: "/research/top-ai-agent-harnesses-survey" })
  expect(slice.pages.map((p) => p.path)).toEqual(["/research/top-ai-agent-harnesses-survey"])
  expect(slice.series.length).toBe(board.series.length)
  expect(sum(slice.series)).toBeGreaterThan(0)
  expect(sum(slice.series)).toBeLessThan(board.people)
})

test("a source filter keeps only that source and the pages it sent people to", () => {
  const slice = sliceBoard(board, { kind: "source", source: "google.com" })
  expect(slice.referrers.map((r) => r.name)).toEqual(["google.com"])
  expect(sum(slice.pages)).toBe(sum(slice.series))
  expect(sum(slice.pages)).toBe(slice.referrers[0]!.people)
})
