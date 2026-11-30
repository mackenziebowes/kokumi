import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import test from "node:test"
import { fileURLToPath } from "node:url"

import { boardFromCounts, type Counts } from "../src/lib/aggregate.ts"
import { parsePosts, type Checkpoint, type Post } from "../src/lib/post.ts"

const now = new Date("2026-11-30T18:00:00.000Z")
const site = "mackenziebowes.com"
const countsPath = fileURLToPath(new URL("../fixtures/counts14.json", import.meta.url))
const postsPath = fileURLToPath(new URL("../fixtures/posts.json", import.meta.url))

async function load<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, "utf8")) as T
}

test("fixture posts stay listed when a path has zero views", async () => {
  const payload = await load<Counts>(countsPath)
  const records = parsePosts(await load(postsPath))
  const board = scored(payload, records, 14)
  assert.equal(board.people, 2062)
  assert.equal(board.pages[0]?.path, "/")
  assert.equal(board.pages.some((page) => page.path === "/research/beacon-health"), false)
  assert.deepEqual(board.posts.map((post) => post.path), records.map((post) => post.path))
  assert.equal(seen(payload, "/research/beacon-health"), false)

  const quiet = board.posts[0]
  assert.equal(day(quiet), "2026-11-22")
  assert.equal(people(quiet?.day1), 0)
  assert.equal(people(quiet?.day7), 0)

  const survey = byPath(board, "/research/top-ai-agent-harnesses-survey")
  assert.equal(day(survey), "2026-11-18")
  assert.equal(firstDay(payload, survey.path), "2026-11-17")
  assert.equal(people(survey.day1), 2)
  assert.equal(survey.day7.state === "counted" ? survey.day7.day : "", "2026-11-24")
  assert.equal(people(survey.day7), 2)
  assert.equal(mark(survey.day7), "below")
  assert.equal(survey.day30.state, "outside")

  const offer = byPath(board, "/offers/ai-setup-sprint")
  assert.equal(day(offer), "2026-11-19")
  assert.equal(firstDay(payload, offer.path), "2026-11-20")
  assert.equal(people(offer.day1), 0)

  const product = board.posts.find((post) => post.label === "product")
  assert.equal(product?.day1.state, "outside")
  assert.equal(people(product?.day7), 1)

  const tofu = byPath(board, "/research/content-distribution/tofu-mofu-bofu")
  assert.equal(tofu.day1.state, "outside")
  assert.equal(people(tofu.day30), 3)

  const week = scored(payload, records, 7)
  assert.equal(week.medianPeople, 145.5)
  assert.equal(people(week.posts[1]?.day1), 2)
})

test("the fixture server lists the zero-view post", async () => {
  const token = process.env.KOKUMI_READ_TOKEN
  const force = process.env.KOKUMI_USE_FIXTURE
  delete process.env.KOKUMI_READ_TOKEN
  delete process.env.KOKUMI_USE_FIXTURE
  try {
    const { loadBoard } = await import("./load.ts")
    const board = await loadBoard(14)
    assert.equal(board.source, "fixture")
    assert.equal(board.posts[0]?.path, "/research/beacon-health")
    assert.equal(people(board.posts[0]?.day1), 0)
    assert.equal(board.pages.some((page) => page.path === board.posts[0]?.path), false)
  } finally {
    setEnv("KOKUMI_READ_TOKEN", token)
    setEnv("KOKUMI_USE_FIXTURE", force)
  }
})

function scored(payload: Counts, records: Post[], requestedDays: number) {
  return boardFromCounts(payload, { requestedDays, now, source: "fixture", site, posts: records })
}

function byPath(result: { posts: { path: string }[] }, path: string) {
  const post = result.posts.find((row) => row.path === path)
  assert.ok(post)
  return post
}

function day(post: { publish: { state: string; day?: string } } | undefined): string {
  assert.equal(post?.publish.state, "dated")
  return post?.publish.state === "dated" ? (post.publish.day ?? "") : ""
}

function people(point: Checkpoint | undefined): number {
  assert.equal(point?.state, "counted")
  return point?.state === "counted" ? point.people : -1
}

function mark(point: Checkpoint): string {
  return point.state === "counted" ? point.againstMedian : point.state
}

function seen(payload: Counts, path: string): boolean {
  return payload.beacon.some((row) => row.path === path) || payload.beacon_by_day.some((row) => row.path === path)
}

function firstDay(payload: Counts, path: string): string {
  return payload.beacon_by_day.filter((row) => row.path === path && row.n > 0).map((row) => row.day).sort()[0] ?? ""
}

function setEnv(name: string, value: string | undefined) {
  if (value === undefined) delete process.env[name]
  else process.env[name] = value
}
