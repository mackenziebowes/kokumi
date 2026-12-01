import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import { fileURLToPath } from "node:url"

import { boardFromCounts, type Counts } from "../src/lib/aggregate.ts"
import { parsePosts } from "../src/lib/post.ts"
import { CONFIDENCE_LEGEND, deriveWhatMoved } from "../src/lib/what-moved.ts"

const countsPath = fileURLToPath(new URL("../fixtures/counts14.json", import.meta.url))
const postsPath = fileURLToPath(new URL("../fixtures/posts.json", import.meta.url))
const now = new Date("2026-11-30T18:00:00.000Z")

test("deriveWhatMoved surfaces peak day breakout, verified share, and confidence legend", async () => {
  const counts = JSON.parse(await readFile(countsPath, "utf8")) as Counts
  const posts = parsePosts(JSON.parse(await readFile(postsPath, "utf8")))
  const board = boardFromCounts(counts, {
    requestedDays: 14,
    now,
    source: "fixture",
    site: "mackenziebowes.com",
    posts,
  })
  const signals = deriveWhatMoved(board)
  assert.equal(signals.length, 3)
  assert.equal(signals[0]?.id, "peak-day")
  assert.equal(signals[0]?.tone, "moved")
  assert.match(signals[0]?.label ?? "", /344 people/)
  assert.equal(signals[1]?.id, "top-page")
  assert.equal(signals[2]?.tone, "verified")
  assert.equal(CONFIDENCE_LEGEND.length, 4)
})
