import { expect, test } from "bun:test"

import { boardFromCounts, type Counts } from "../src/lib/aggregate.ts"
import { parseCampaigns } from "../src/lib/campaigns.ts"
import { loaded, parsePrivacy } from "../src/lib/feeds.ts"
import {
  copyReducer,
  formatCampaignsMarkdown,
  formatPrivacyAuditMarkdown,
  formatSponsorAiMarkdown,
  formatWhatMovedMarkdown,
  proofJson,
} from "../src/lib/proof-export.ts"
import { boardForRequest } from "./source.ts"

const read = (name: string) => Bun.file(new URL(`../fixtures/${name}`, import.meta.url)).json()
const counts = (await read("counts14.json")) as Counts
const privacy = parsePrivacy(await read("privacy.json"))
const campaigns = parseCampaigns(await read("campaigns.json"))
const now = new Date("2026-11-30T18:00:00.000Z")
const board = boardFromCounts(counts, { requestedDays: 14, now, source: "fixture", site: "example.com", privacy: loaded(privacy) })
const TOKEN = "secret-token-value"

const all = () => [
  formatWhatMovedMarkdown(board),
  formatSponsorAiMarkdown(board),
  formatPrivacyAuditMarkdown(privacy, board),
  formatCampaignsMarkdown(campaigns, board),
  proofJson(board.agentLedger),
]

test("exports are deterministic and carry no em or en dash", () => {
  expect(all()).toEqual(all())
  for (const text of all()) expect(text).not.toMatch(/[\u2013\u2014]/)
})

test("what moved names the site, range, source and the fixture dip day", () => {
  const md = formatWhatMovedMarkdown(board)
  expect(md.startsWith("# What moved on example.com, 17 Nov to 30 Nov\n")).toBe(true)
  expect(md).toContain("Source: bundled fixture, not live data.")
  expect(md).toContain("- **28 Nov: 344 people**")
  expect(md).toContain("Agents: 1,215 verified, 25 claimed")
})

test("sponsor AI proof keeps verified and claimed in separate sections", () => {
  const md = formatSponsorAiMarkdown(board)
  const v = md.indexOf("## IP-verified (published CIDR): 1,215")
  const c = md.indexOf("## Claimed (user-agent only): 25")
  expect(v).toBeGreaterThan(0)
  expect(c).toBeGreaterThan(v)
  expect(md.slice(v, c)).not.toContain("ClaudeBot")
  expect(md).toContain("Reads: 1,024 HTML page, 191 .md twin, 0 /llms.txt.")
  expect(md).toContain("- Unconfirmed browser: 19,689")
})

test("privacy audit is a Markdown table of every row with pipes escaped", () => {
  const md = formatPrivacyAuditMarkdown({ ...privacy, rows: [...privacy.rows, { name: "A|B", keeps: "x", omits: "y" }] }, board)
  expect(md).toContain("Raw IP opt-in: off.")
  expect(md.split("\n").filter((l) => l.startsWith("| ")).length).toBe(privacy.rows.length + 3)
  expect(md).toContain("| A\\|B | x | y |")
})

test("no export from a live board leaks the read token", async () => {
  const live = await boardForRequest({
    requestedDays: 14, now, site: "example.com", token: TOKEN, origin: "https://example.test", forceFixture: false, fixture: counts,
    fetchImpl: async (url) => new Response(JSON.stringify(url.includes("/counts") ? counts : url.includes("/privacy") ? privacy : {}), { status: 200 }),
  })
  const texts = [formatWhatMovedMarkdown(live), formatSponsorAiMarkdown(live), proofJson(live)]
  for (const text of texts) expect(text).not.toContain(TOKEN)
  expect(texts[0]).toContain("Source: live from /api/v1/counts.")
})

test("copy state: idle to copied or failed, and reset returns to idle", () => {
  expect(copyReducer("idle", "copied")).toBe("copied")
  expect(copyReducer("idle", "failed")).toBe("failed")
  expect(copyReducer("copied", "reset")).toBe("idle")
  expect(copyReducer("failed", "copied")).toBe("copied")
})
