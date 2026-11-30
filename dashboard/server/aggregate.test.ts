import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import { fileURLToPath } from "node:url"

import { boardFromCounts, type Counts } from "../src/lib/aggregate.ts"
import { boardForRequest } from "./source.ts"

const fixturePath = fileURLToPath(new URL("../fixtures/counts14.json", import.meta.url))
const now = new Date("2026-11-30T18:00:00.000Z")

async function fixture(): Promise<Counts> {
  return JSON.parse(await readFile(fixturePath, "utf8")) as Counts
}

test("14 day fixture: people, agents, home page, median", async () => {
  const board = boardFromCounts(await fixture(), {
    requestedDays: 14,
    now,
    source: "fixture",
    site: "mackenziebowes.com",
  })
  assert.equal(board.people, 2062)
  assert.equal(board.series.length, 14)
  assert.equal(board.totalsMatchSeries, true)
  assert.equal(board.shortfall, false)
  assert.equal(board.medianPeople, 155)
  assert.deepEqual(board.latestComplete, { day: "2026-11-29", people: 169 })
  assert.deepEqual(board.latestPartial, { day: "2026-11-30", people: 101 })
  assert.equal(board.agents.verified, 1215)
  assert.equal(board.agents.claimed, 25)
  assert.equal(board.agents.total, 1240)
  const home = board.pages[0]
  assert.equal(home?.path, "/")
  assert.equal(home?.people, 145)
  assert.equal(home?.agents, 71)
  assert.equal(home?.browser, 1386)
  assert.equal(home?.unrecognised, 1605)
  assert.equal(board.referrers[0]?.name, "google.com")
  assert.equal(board.referrers[0]?.people, 17)
  assert.equal(board.referrers[0]?.edge, 38)
  assert.equal(board.tags[0]?.name, "chatgpt-com")
  assert.equal(board.tags[0]?.people, 15)
  assert.equal(board.series.find((point) => point.day === "2026-11-25")?.people, 22)
  assert.equal(board.series.find((point) => point.day === "2026-11-28")?.people, 344)
  assert.equal(JSON.stringify(board).includes("\u2014"), false)
  assert.equal(board.notes.some((note) => note.includes("still in progress")), true)
})

test("7 day switch windows people only", async () => {
  const board = boardFromCounts(await fixture(), {
    requestedDays: 7,
    now,
    source: "fixture",
    site: "mackenziebowes.com",
  })
  assert.equal(board.people, 1058)
  assert.equal(board.series[0]?.day, "2026-11-24")
  assert.equal(board.medianPeople, 145.5)
  assert.equal(board.totalsMatchSeries, false)
  assert.equal(board.agents.total, 1240)
  assert.equal(board.pages[0]?.people, 145)
  assert.match(board.notes[0] ?? "", /keeps no day/)
})

test("28 days cannot invent days the payload does not have", async () => {
  const board = boardFromCounts(await fixture(), {
    requestedDays: 28,
    now,
    source: "fixture",
    site: "mackenziebowes.com",
  })
  assert.equal(board.people, 2062)
  assert.equal(board.shortfall, true)
  assert.match(board.notes.join(" "), /Asked for 28 days/)
})

test("live fetch sends the bearer token and the board does not keep it", async () => {
  const counts = await fixture()
  let seen = ""
  const board = await boardForRequest({
    requestedDays: 14,
    now,
    site: "mackenziebowes.com",
    token: "secret-token-value",
    origin: "https://example.test",
    forceFixture: false,
    fixture: counts,
    fetchImpl: async (url, init) => {
      seen = `${url} ${init.headers.authorization}`
      return new Response(JSON.stringify(counts), { status: 200 })
    },
  })
  assert.equal(seen, "https://example.test/api/v1/counts?days=14 Bearer secret-token-value")
  assert.equal(JSON.stringify(board).includes("secret-token-value"), false)
  assert.equal(board.source, "live")
})

test("a missing token stays on the fixture and does not call out", async () => {
  const counts = await fixture()
  let called = false
  const board = await boardForRequest({
    requestedDays: 14,
    now,
    site: "mackenziebowes.com",
    token: "   ",
    forceFixture: false,
    fixture: counts,
    fetchImpl: async () => {
      called = true
      return new Response("no", { status: 500 })
    },
  })
  assert.equal(called, false)
  assert.equal(board.source, "fixture")
  assert.equal(board.people, 2062)
})
