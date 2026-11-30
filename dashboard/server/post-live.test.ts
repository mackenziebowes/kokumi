import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import { fileURLToPath } from "node:url"

import type { Counts } from "../src/lib/aggregate.ts"
import { parsePosts } from "../src/lib/post.ts"
import { boardForRequest } from "./source.ts"

const now = new Date("2026-11-30T18:00:00.000Z")
const countsPath = fileURLToPath(new URL("../fixtures/counts14.json", import.meta.url))
const postsPath = fileURLToPath(new URL("../fixtures/posts.json", import.meta.url))

test("a live board leaves the post catalog off", async () => {
  const payload = JSON.parse(await readFile(countsPath, "utf8")) as Counts
  const posts = parsePosts(JSON.parse(await readFile(postsPath, "utf8")))
  const board = await boardForRequest({
    requestedDays: 14,
    now,
    site: "mackenziebowes.com",
    token: "secret-token-value",
    origin: "https://example.test",
    forceFixture: false,
    fixture: payload,
    posts,
    fetchImpl: async () => new Response(JSON.stringify(payload), { status: 200 }),
  })
  assert.equal(board.source, "live")
  assert.equal(board.posts.length, 0)
  assert.equal(JSON.stringify(board).includes("secret-token-value"), false)
  assert.equal(JSON.stringify(board).includes("Beacon health"), false)
})
