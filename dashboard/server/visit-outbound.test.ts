import { expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const VISIT_JS = readFileSync(join(import.meta.dir, "../../assets/visit.js"), "utf8")

test("outbound clicks keep host and path, and mailto keeps only the subject", () => {
  const sent: { route: string; body: { events?: { c: string }[] } }[] = []
  const listeners: { type: string; fn: (ev: { target: unknown }) => void }[] = []
  const fn = new Function(
    "window", "document", "location", "history", "navigator", "screen",
    "matchMedia", "fetch", "performance", "addEventListener",
    VISIT_JS,
  )
  fn(
    {},
    {
      currentScript: { getAttribute: () => "", hasAttribute: () => false },
      querySelector: () => null,
      querySelectorAll: () => [],
      referrer: "",
      visibilityState: "visible",
      documentElement: { scrollHeight: 800 },
      addEventListener: (type: string, cb: (ev: { target: unknown }) => void) => listeners.push({ type, fn: cb }),
    },
    { protocol: "https:", hostname: "mackenziebowes.com", href: "https://mackenziebowes.com/tools/cadence", pathname: "/tools/cadence", search: "", hash: "" },
    { replaceState: () => {} },
    { language: "en", sendBeacon: () => true },
    { width: 800, height: 600 },
    () => ({ matches: true }),
    (route: string, init: { body: string }) => { sent.push({ route, body: JSON.parse(init.body) }); return Promise.resolve({}) },
    { now: () => 0 },
    () => {},
  )
  const click = listeners.find((l) => l.type === "click")
  const anchor = (href: string) => ({ getAttribute: (k: string) => (k === "href" ? href : "") })
  click?.fn({ target: { closest: () => anchor("https://github.com/mb/cadence?utm_source=page") } })
  click?.fn({ target: { closest: () => anchor("mailto:owner@example.com?subject=Outcome%20inquiry") } })
  click?.fn({ target: { closest: () => anchor("https://www.mackenziebowes.com/offers") } })
  const names = sent.filter((s) => s.route === "/api/events").flatMap((s) => s.body.events ?? []).map((e) => e.c)
  expect(names).toEqual(["outbound:github.com/mb/cadence", "mailto:Outcome inquiry"])
})
