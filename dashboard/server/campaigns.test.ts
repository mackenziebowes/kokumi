import { expect, test } from "bun:test"

import type { Counts } from "../src/lib/aggregate.ts"
import {
  filterCampaignRows,
  formatLandingRate,
  isMobileDropOff,
  parseCampaigns,
  UNSUPPORTED_CAMPAIGNS_NOTE,
} from "../src/lib/campaigns.ts"
import { formatCampaignsMarkdown } from "../src/lib/proof-export.ts"
import { boardForRequest } from "./source.ts"

const read = (name: string) => Bun.file(new URL(`../fixtures/${name}`, import.meta.url)).json()
const counts = (await read("counts14.json")) as Counts
const fixture = parseCampaigns(await read("campaigns.json"))
const now = new Date("2026-11-30T18:00:00.000Z")

test("campaigns fixture separates preview bots, flags mobile drop-off, and filters cleanly", () => {
  expect(fixture.links.length).toBe(3)
  expect(fixture.campaigns.length).toBe(4)

  const drop = fixture.campaigns.find((r) => r.link_key === "ig/offer")!
  expect(isMobileDropOff(drop)).toBe(true)
  expect(formatLandingRate(drop.landing_rate)).toBe("45%")

  const x = fixture.campaigns.find((r) => r.link_key === "x/launch")!
  expect(isMobileDropOff(x)).toBe(false)
  expect(x.preview_bots).toBe(9)

  const organic = fixture.campaigns.find((r) => r.link_key === "")!
  expect(formatLandingRate(organic.landing_rate)).toBe("n/a")

  expect(filterCampaignRows(fixture.campaigns, "x", "all")).toHaveLength(1)
  expect(filterCampaignRows(fixture.campaigns, "all", "show-hn")).toHaveLength(1)
})

test("boardForRequest hydrates live /api/v1/campaigns and degrades cleanly on 404", async () => {
  const live = await boardForRequest({
    requestedDays: 14, now, site: "example.com", token: "tok", origin: "https://example.test",
    forceFixture: false, fixture: counts,
    fetchImpl: async (url) => {
      if (url.includes("/api/v1/counts")) return new Response(JSON.stringify(counts), { status: 200 })
      if (url.includes("/api/v1/campaigns")) return new Response(JSON.stringify(fixture), { status: 200 })
      return new Response(JSON.stringify({}), { status: 200 })
    },
  })
  expect(live.campaigns.status).toBe("loaded")
  if (live.campaigns.status === "loaded") {
    expect(live.campaigns.data.campaigns).toHaveLength(4)
  }

  const oldWorker = await boardForRequest({
    requestedDays: 14, now, site: "example.com", token: "tok", origin: "https://example.test",
    forceFixture: false, fixture: counts,
    fetchImpl: async (url) => {
      if (url.includes("/api/v1/counts")) return new Response(JSON.stringify(counts), { status: 200 })
      if (url.includes("/api/v1/campaigns")) return new Response("Not found", { status: 404 })
      return new Response(JSON.stringify({}), { status: 200 })
    },
  })
  expect(oldWorker.campaigns).toEqual({ status: "unsupported", note: UNSUPPORTED_CAMPAIGNS_NOTE })
})

test("formatCampaignsMarkdown is deterministic and free of em dashes", () => {
  const md = formatCampaignsMarkdown(fixture, { site: "example.com", source: "fixture" })
  expect(md).toContain("/go/ig/offer")
  expect(md).toContain("drop-off")
  expect(md).not.toMatch(/[\u2013\u2014]/)
})
