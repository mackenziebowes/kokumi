import { expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

import {
  parseCampaignBeacon,
  parseCampaignHitRow,
  parseCampaignLink,
  parseRedirectTarget,
  parseUtmTuple,
} from "../../contracts/generated/campaigns/ts/contracts.ts"
import golden from "../../contracts/generated/campaigns/vectors/golden.json"

const VISIT_JS = readFileSync(join(import.meta.dir, "../../assets/visit.js"), "utf8")

function runVisit(fullUrl: string) {
  const u = new URL(fullUrl)
  let replacedUrl: string | null = null
  const sent: { route: string; body: Record<string, unknown> }[] = []
  const loc = { pathname: u.pathname, search: u.search, hash: u.hash }
  const fn = new Function(
    "document", "location", "history", "navigator", "screen",
    "matchMedia", "fetch", "performance", "addEventListener",
    VISIT_JS,
  )
  fn(
    {
      currentScript: { getAttribute: () => "" },
      querySelector: () => null,
      referrer: "",
      visibilityState: "visible",
      documentElement: { scrollHeight: 800 },
      addEventListener: () => {},
    },
    loc,
    { replaceState: (_s: unknown, _t: string, next: string) => { replacedUrl = next } },
    { language: "en-US" },
    { width: 1440, height: 900 },
    () => ({ matches: true }),
    (route: string, init: { body: string }) => {
      sent.push({ route, body: JSON.parse(init.body) })
      return Promise.resolve({})
    },
    { now: () => 0 },
    () => {},
  )
  return { replacedUrl, hit: sent[0]?.body ?? {} }
}

test("scrubs _k with history.replaceState while keeping other query params and hash", () => {
  const { replacedUrl, hit } = runVisit("https://example.com/posts/launch?_k=x/launch&foo=1#sec")
  expect(replacedUrl).toBe("/posts/launch?foo=1#sec")
  expect(hit._k).toBe("x/launch")
  expect(hit.path).toBe("/posts/launch")
  expect(parseCampaignBeacon(hit).ok).toBe(true)
})

test("captures 5-field UTMs, preserves ref precedence, and drops blank inputs", () => {
  const full = runVisit("https://example.com/p?utm_source=nl&utm_medium=email&utm_campaign=dec&utm_content=top&utm_term=rust")
  expect(full.replacedUrl).toBeNull()
  expect(full.hit).toMatchObject({
    ref: "nl", utm_source: "nl", utm_medium: "email",
    utm_campaign: "dec", utm_content: "top", utm_term: "rust",
  })
  expect(parseCampaignBeacon(full.hit).ok).toBe(true)

  const refWins = runVisit("https://example.com/p?ref=custom&utm_source=x")
  expect(refWins.hit.ref).toBe("custom")
  expect(refWins.hit.utm_source).toBe("x")

  const blank = runVisit("https://example.com/p?utm_source=%20%20&utm_medium=")
  expect(blank.hit.utm_source).toBeUndefined()
  expect(blank.hit.utm_medium).toBeUndefined()
  expect(blank.hit._k).toBeUndefined()
  expect(parseCampaignBeacon(blank.hit).ok).toBe(true)
})

test("executes all platonic golden vectors", () => {
  for (const c of golden.cases) {
    const res =
      c.target === "RedirectTarget" ? parseRedirectTarget(c.input)
      : c.target === "UtmTuple" ? parseUtmTuple(c.input)
      : c.target === "CampaignLink" ? parseCampaignLink(c.input)
      : c.target === "CampaignHitRow" ? parseCampaignHitRow(c.input)
      : parseCampaignBeacon(c.input)
    expect(res.ok).toBe(c.valid)
    if (!res.ok && c.error_field) expect(res.field).toBe(c.error_field)
  }
})
