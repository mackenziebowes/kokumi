import assert from "node:assert/strict"
import test from "node:test"

import { againstMedian, checkpoint, countsSpan, parsePosts, publishState, scorePosts } from "../src/lib/post.ts"

test("publish time becomes the day in the configured zone, or undated", () => {
  assert.deepEqual(publishState("nope"), { state: "undated" })
  assert.deepEqual(publishState("2026-11-18T06:30:00.000Z", "Etc/GMT+8"), { state: "dated", day: "2026-11-17" })
  assert.deepEqual(publishState("2026-11-18T08:30:00.000Z", "Etc/GMT+8"), { state: "dated", day: "2026-11-18" })
  assert.deepEqual(publishState("2026-11-18T06:30:00.000Z"), { state: "dated", day: "2026-11-18" })
})

test("an undated publish does not read counts", () => {
  let reads = 0
  const point = checkpoint("day1", { state: "undated" }, { from: "2026-11-01", to: "2026-11-30" }, () => {
    reads += 1
    return 9
  }, 10)
  assert.deepEqual(point, { state: "undated", name: "day1" })
  assert.equal(reads, 0)
})

test("a day outside the payload does not read counts", () => {
  let reads = 0
  const point = checkpoint(
    "day7",
    { state: "dated", day: "2026-11-01" },
    { from: "2026-11-17", to: "2026-11-30" },
    () => {
      reads += 1
      return 9
    },
    10,
  )
  assert.deepEqual(point, { state: "outside", name: "day7", day: "2026-11-07" })
  assert.equal(reads, 0)
})

test("a day inside the payload counts people once and marks the median", () => {
  const span = { from: "2026-11-17", to: "2026-11-30" }
  const dated = { state: "dated" as const, day: "2026-11-17" }
  let reads = 0
  const on = () => {
    reads += 1
    return 4
  }
  assert.deepEqual(checkpoint("day1", dated, span, on, 10), {
    state: "counted",
    name: "day1",
    day: "2026-11-17",
    people: 4,
    againstMedian: "below",
  })
  assert.equal(reads, 1)
  const end = checkpoint("day1", { state: "dated", day: "2026-11-30" }, span, () => 1, 1)
  assert.equal(end.state, "counted")
  assert.equal(checkpoint("day7", dated, span, () => 4, 4).day, "2026-11-23")
  const day30 = checkpoint("day30", dated, span, () => 4, 4)
  assert.equal(day30.state, "outside")
  if (day30.state === "outside") assert.equal(day30.day, "2026-12-16")
  assert.equal(againstMedian(11, 10), "above")
  assert.equal(againstMedian(10, 10), "at")
  assert.equal(againstMedian(9, 10), "below")
  assert.equal(againstMedian(9, 0), "no-median")
})

test("the join sums that path on that day and keeps a zero", () => {
  const rows = scorePosts(
    [
      { path: "/a", title: "A", publishedAt: "2026-11-17T18:00:00.000Z", label: "post" },
      { path: "/missing", title: "Missing", publishedAt: "2026-11-17T18:00:00.000Z", label: "product" },
    ],
    {
      from: "2026-11-17",
      beacon_by_day: [
        { path: "/a", day: "2026-11-17", n: 2 },
        { path: "/a", day: "2026-11-17", n: 3 },
        { path: "/a", day: "2026-11-18", n: 9 },
        { path: "/b", day: "2026-11-17", n: 8 },
      ],
    },
    5,
  )
  assert.equal(rows[0]?.day1.state, "counted")
  if (rows[0]?.day1.state === "counted") {
    assert.equal(rows[0].day1.people, 5)
    assert.equal(rows[0].day1.againstMedian, "at")
  }
  assert.equal(rows[1]?.day1.state, "counted")
  if (rows[1]?.day1.state === "counted") assert.equal(rows[1].day1.people, 0)
})

test("the payload span includes days that have no rows", () => {
  assert.deepEqual(countsSpan({ from: "2026-11-01", beacon_by_day: [{ day: "2026-11-30" }] }), {
    from: "2026-11-01",
    to: "2026-11-30",
  })
  const [row] = scorePosts(
    [{ path: "/a", title: "A", publishedAt: "2026-11-01T19:00:00.000Z", label: "offer" }],
    { from: "2026-11-01", beacon_by_day: [{ path: "/a", day: "2026-11-30", n: 3 }] },
    10,
  )
  assert.equal(row?.day1.state, "counted")
  if (row?.day1.state === "counted") assert.equal(row.day1.people, 0)
  assert.equal(row?.day7.state, "counted")
  if (row?.day7.state === "counted") assert.equal(row.day7.people, 0)
  if (row?.day30.state === "counted") {
    assert.equal(row.day30.day, "2026-11-30")
    assert.equal(row.day30.people, 3)
    assert.equal(row.day30.againstMedian, "below")
  }
})

test("parsePosts keeps one label and drops extra fields", () => {
  const parsed = parsePosts([
    { path: "/a", title: "A", publishedAt: "2026-11-01T00:00:00.000Z", label: "post", secret: "nope" },
  ])
  assert.deepEqual(parsed, [{ path: "/a", title: "A", publishedAt: "2026-11-01T00:00:00.000Z", label: "post" }])
  assert.throws(() => parsePosts([{ path: "/a", title: "A", publishedAt: "2026-11-01", label: ["post", "offer"] }]))
  assert.throws(() => parsePosts({ path: "/a" }))
})
