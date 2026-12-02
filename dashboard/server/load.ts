import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"

import type { Counts } from "../src/lib/aggregate.ts"
import { parseCampaigns } from "../src/lib/campaigns.ts"
import { parseCitations } from "../src/lib/citations.ts"
import { parseHealth, parsePrivacy } from "../src/lib/feeds.ts"
import { parsePosts } from "../src/lib/post.ts"
import { readConfig } from "./config.ts"
import { boardForRequest } from "./source.ts"

const json = (name: string) =>
  readFile(fileURLToPath(new URL(`../fixtures/${name}`, import.meta.url)), "utf8").then((text) => JSON.parse(text) as unknown)

let fixturesPromise: ReturnType<typeof loadFixtures> | undefined

async function loadFixtures() {
  const [counts, posts, health, privacy, citations, campaigns] = await Promise.all(
    ["counts14.json", "posts.json", "health.json", "privacy.json", "citations.json", "campaigns.json"].map(json),
  )
  return {
    fixture: counts as Counts,
    posts: parsePosts(posts),
    fixtureHealth: parseHealth(health),
    fixturePrivacy: parsePrivacy(privacy),
    fixtureCitations: parseCitations(citations),
    fixtureCampaigns: parseCampaigns(campaigns),
  }
}

// Local dev and `vite preview`. Reads KOKUMI_* from the process environment.
// With no token, or with KOKUMI_USE_FIXTURE=1, the bundled fixtures are the data.
export async function loadBoard(requestedDays: number) {
  const config = readConfig(process.env)
  fixturesPromise ??= loadFixtures()
  return boardForRequest({ requestedDays, now: new Date(), ...config, ...(await fixturesPromise) })
}
