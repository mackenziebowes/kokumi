import assert from "node:assert/strict"
import test from "node:test"

import { boardFromCounts, type Counts } from "../src/lib/aggregate.ts"

const now = new Date("2026-11-30T18:00:00.000Z")
const fixture = async () => (await Bun.file(new URL("../fixtures/counts14.json", import.meta.url)).json()) as Counts

test("agent ledger keeps verified and claimed apart, splits page, twin and llms.txt, quarantines the rest", async () => {
  const { verified, claimed, quarantine } = boardFromCounts(await fixture(), { requestedDays: 14, now, source: "fixture", site: "x" }).agentLedger
  assert.deepEqual(verified.kinds, { page: 1024, twin: 191, llms: 0, other: 0, total: 1215 })
  assert.deepEqual(claimed.kinds, { page: 18, twin: 7, llms: 0, other: 0, total: 25 })
  assert.deepEqual(quarantine.unconfirmedBrowser, { page: 16259, twin: 3366, llms: 64, other: 0, total: 19689 })
  assert.deepEqual(quarantine.unrecognised, { page: 6612, twin: 1149, llms: 44, other: 0, total: 7805 })
  const sum = (rows: typeof verified.crawlers) => rows.reduce((n, r) => n + r.kinds.total, 0)
  assert.equal(sum(verified.crawlers), 1215)
  assert.equal(sum(claimed.crawlers), 25)
})

test("a crawler seen both verified and claimed appears in each ledger separately", () => {
  const row = (audience: string, kind: string, path: string, n: number) =>
    ({ audience, kind, path, n, operator: "OpenAI", product: "GPTBot", ref: "", referrer_host: "" })
  const counts: Counts = {
    beacon: [],
    beacon_by_day: [],
    edge: [row("verified-agent", "page", "/a", 5), row("claimed-agent", "page", "/a", 2), row("verified-agent", "twin", "/a.md", 3), row("verified-agent", "llms.txt", "/llms.txt", 1)],
  }
  const { verified, claimed } = boardFromCounts(counts, { requestedDays: 14, now, source: "fixture", site: "x" }).agentLedger
  assert.deepEqual(verified.crawlers, [{ operator: "OpenAI", product: "GPTBot", kinds: { page: 5, twin: 3, llms: 1, other: 0, total: 9 } }])
  assert.deepEqual(claimed.crawlers, [{ operator: "OpenAI", product: "GPTBot", kinds: { page: 2, twin: 0, llms: 0, other: 0, total: 2 } }])
})
