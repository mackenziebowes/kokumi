import { expect, test } from "bun:test"

import { boardFromCounts, type Counts } from "../src/lib/aggregate.ts"
import {
  CITATION_STATES,
  filterCitationRows,
  formatRatio,
  parseCitations,
  UNSUPPORTED_CITATIONS_NOTE,
} from "../src/lib/citations.ts"
import { formatCitationsMarkdown } from "../src/lib/proof-export.ts"
import { boardForRequest } from "./source.ts"

const read = (name: string) => Bun.file(new URL(`../fixtures/${name}`, import.meta.url)).json()
const counts = (await read("counts14.json")) as Counts
const rawCitations = await read("citations.json")
const citations = parseCitations(rawCitations)
const now = new Date("2026-11-30T18:00:00.000Z")

test("shared citations.json fixture covers all states, ratios, and meta", () => {
  expect(citations.days).toBe(14)
  expect(citations.meta?.ranges_vintage).toBe("2026-10-17")
  expect(citations.meta?.twin_paths_folded).toBe(2)
  expect(citations.meta?.claimed_quarantined).toBe(25)
  const states = new Set(citations.rows.map((r) => r.state))
  for (const { id } of CITATION_STATES) expect(states.has(id)).toBe(true)
  expect(formatRatio(citations.rows[0]!.ratio)).toBe("8/100")
  expect(formatRatio(citations.rows[2]!.ratio)).toBe("<5 reads")
})

test("client state filter isolates zero-click and converting pages cleanly", () => {
  expect(filterCitationRows(citations.rows, "all").length).toBe(6)
  expect(filterCitationRows(citations.rows, "zero-click-absorption").map((r) => r.canonical_path)).toEqual(["/notes/zero-click-guide"])
  expect(filterCitationRows(citations.rows, "cited-converting").map((r) => r.canonical_path)).toEqual(["/research/beacon-health"])
})

test("live hydration loads citations and 404 degrades to non-fatal unsupported state", async () => {
  const TOKEN = "tok-secret"
  const live = await boardForRequest({
    requestedDays: 14, now, site: "example.com", token: TOKEN, origin: "https://example.test", forceFixture: false, fixture: counts,
    fetchImpl: async (url) => new Response(JSON.stringify(url.includes("/counts") ? counts : url.includes("/citations") ? rawCitations : {}), { status: 200 }),
  })
  expect(live.citations.state).toBe("loaded")
  const md = formatCitationsMarkdown(citations, live)
  expect(md).toContain("ranges_vintage=2026-10-17")
  expect(md).toContain("twin_paths_folded=2")
  expect(md).toContain("claimed_quarantined=25")
  expect(md).not.toMatch(/[\u2013\u2014]/)
  expect(md).not.toContain(TOKEN)

  const oldWorker = await boardForRequest({
    requestedDays: 14, now, site: "example.com", token: TOKEN, origin: "https://example.test", forceFixture: false, fixture: counts,
    fetchImpl: async (url) => {
      if (url.includes("/citations")) return new Response("not found", { status: 404 })
      return new Response(JSON.stringify(url.includes("/counts") ? counts : {}), { status: 200 })
    },
  })
  expect(oldWorker.citations).toEqual({ state: "unsupported", note: UNSUPPORTED_CITATIONS_NOTE })
})
