import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"

import type { Counts } from "../src/lib/aggregate.ts"
import { parsePosts, type Post } from "../src/lib/post.ts"
import { boardForRequest } from "./source.ts"

const fixturePath = fileURLToPath(new URL("../fixtures/counts14.json", import.meta.url))
const postsPath = fileURLToPath(new URL("../fixtures/posts.json", import.meta.url))

let fixturePromise: Promise<Counts> | undefined
let postsPromise: Promise<Post[]> | undefined

function fixture(): Promise<Counts> {
  fixturePromise ??= readFile(fixturePath, "utf8").then((text) => JSON.parse(text) as Counts)
  return fixturePromise
}

function posts(): Promise<Post[]> {
  postsPromise ??= readFile(postsPath, "utf8").then((text) => parsePosts(JSON.parse(text)))
  return postsPromise
}

// Local dev and `vite preview`. Reads KOKUMI_READ_TOKEN from the process environment.
// With no token, or with KOKUMI_USE_FIXTURE=1, the bundled fixture is the data.
export async function loadBoard(requestedDays: number) {
  const token = process.env.KOKUMI_READ_TOKEN
  const site = process.env.KOKUMI_SITE || "mackenziebowes.com"
  return boardForRequest({
    requestedDays,
    now: new Date(),
    site,
    token,
    origin: process.env.KOKUMI_ORIGIN,
    forceFixture: process.env.KOKUMI_USE_FIXTURE === "1" || !token?.trim(),
    fixture: await fixture(),
    posts: await posts(),
  })
}
