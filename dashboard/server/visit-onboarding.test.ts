import { expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const VISIT_JS = readFileSync(join(import.meta.dir, "../../assets/visit.js"), "utf8")

interface RunOpts {
  url: string
  attrs?: Record<string, string>
  metas?: string[]
  elements?: Record<string, string>[]
  preQueue?: unknown[][]
}

function runVisit(opts: RunOpts) {
  const u = new URL(opts.url)
  const sent: { route: string; body: Record<string, unknown> }[] = []
  const attrs = opts.attrs ?? {}
  const win: Record<string, unknown> = opts.preQueue ? { kokumi: { q: opts.preQueue } } : {}
  const metas = (opts.metas ?? []).map((content) => ({ getAttribute: (k: string) => (k === "content" ? content : "") }))
  const elems = (opts.elements ?? []).map((rec) => ({ getAttribute: (k: string) => rec[k] ?? "" }))
  const fn = new Function(
    "window", "document", "location", "history", "navigator", "screen",
    "matchMedia", "fetch", "performance", "addEventListener",
    VISIT_JS,
  )
  fn(
    win,
    {
      currentScript: {
        getAttribute: (k: string) => attrs[k] ?? "",
        hasAttribute: (k: string) => Object.prototype.hasOwnProperty.call(attrs, k),
      },
      querySelector: () => null,
      querySelectorAll: (sel: string) => (sel.includes("meta") ? metas : sel.includes("data-kokumi-event") ? elems : []),
      referrer: "",
      visibilityState: "visible",
      documentElement: { scrollHeight: 800 },
      addEventListener: () => {},
    },
    { protocol: u.protocol, hostname: u.hostname, pathname: u.pathname, search: u.search, hash: u.hash },
    { replaceState: () => {} },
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
  return { sent, kokumi: win.kokumi as { view: string; skipped?: boolean; event: (c: string, o?: Record<string, unknown>) => void } }
}

test("exposes window.kokumi.event and drains queued calls linked to view", () => {
  const { sent, kokumi } = runVisit({
    url: "https://timelessphoto.ca/contact?sent=1",
    preQueue: [["newsletter", { area: "footer", kind: "submit" }]],
  })
  expect(sent[0].route).toBe("/api/hit")
  expect(sent[1].route).toBe("/api/events")
  expect(sent[1].body.view).toBe(kokumi.view)
  expect(sent[1].body.events).toEqual([{ c: "newsletter", a: "footer", s: "", k: "submitted", n: 1, ms: 0 }])

  kokumi.event("contact_form", { area: "page", section: "Inquiry" })
  expect(sent[2].route).toBe("/api/events")
  expect(sent[2].body).toEqual({
    view: kokumi.view,
    path: "/contact",
    events: [{ c: "contact_form", a: "page", s: "Inquiry", k: "submitted", n: 1, ms: 0 }],
  })
})

test("fires declarative meta and data-kokumi-event tags automatically with zero inline JS", () => {
  const { sent, kokumi } = runVisit({
    url: "https://timelessphoto.ca/contact?sent=1",
    metas: ["contact_form:submit"],
    elements: [{ "data-kokumi-event": "booking_cta", "data-kokumi-area": "hero", "data-kokumi-kind": "clicked" }],
  })
  expect(sent.length).toBe(2)
  expect(sent[1].route).toBe("/api/events")
  expect(sent[1].body.view).toBe(kokumi.view)
  expect(sent[1].body.events).toEqual([
    { c: "contact_form", a: "meta", s: "", k: "submitted", n: 1, ms: 0 },
    { c: "booking_cta", a: "hero", s: "", k: "clicked", n: 1, ms: 0 },
  ])
})

test("skips localhost by default, allows data-allow-local, and enforces data-prod-host", () => {
  const localSkip = runVisit({ url: "http://localhost:4321/" })
  expect(localSkip.sent).toEqual([])
  expect(localSkip.kokumi.skipped).toBe(true)

  const localAllow = runVisit({ url: "http://localhost:4321/", attrs: { "data-allow-local": "" } })
  expect(localAllow.sent.length).toBe(1)

  const wrongHost = runVisit({ url: "https://preview.pages.dev/", attrs: { "data-prod-host": "timelessphoto.ca" } })
  expect(wrongHost.sent).toEqual([])

  const wwwMatch = runVisit({ url: "https://www.timelessphoto.ca/", attrs: { "data-prod-host": "timelessphoto.ca" } })
  expect(wwwMatch.sent.length).toBe(1)
})
