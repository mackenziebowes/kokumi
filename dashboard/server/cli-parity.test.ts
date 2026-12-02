import { expect, test } from "bun:test"

import { RANGE_DAYS } from "../src/lib/aggregate.ts"
import type { BoardFilter } from "../src/lib/board-filter.ts"
import { cliParity, NO_DIRECT_FILTER, type CliState } from "../src/lib/cli-parity.ts"
import { DETAIL_VIEWS } from "../src/lib/views.ts"

const base: CliState = { days: 14, view: "pages", filter: { kind: "none" }, postPaths: ["/research/beacon-health"], healthAlert: false }
const at = (over: Partial<CliState>) => cliParity({ ...base, ...over })

// Flags each shipped subcommand takes (cli/src/domain/registry.rs), positional args aside.
const FLAGS: Record<string, string[]> = {
  moved: ["--since", "--budget"],
  post: [],
  agents: ["--cited", "--by-page", "--since"],
  citations: ["--since", "--state", "--meta", "--budget", "--format"],
  campaigns: ["--since", "--channel", "--campaign", "--budget", "--format"],
  privacy: ["--table"],
  health: [],
}

function assertShipped(command: string) {
  const [bin, sub, ...rest] = command.split(" ")
  expect(bin).toBe("kokumi")
  expect(Object.keys(FLAGS)).toContain(sub!)
  for (const word of rest.filter((w) => w.startsWith("--"))) expect(FLAGS[sub!]).toContain(word)
  const since = rest[rest.indexOf("--since") + 1]
  if (rest.includes("--since")) expect(since).toMatch(/^(yesterday|\d+d|\d{4}-\d{2}-\d{2})$/)
}

test("the window, a day, a post path and the two fixed views map to their commands", () => {
  expect(at({})).toEqual({ command: "kokumi moved --since 14d --budget 2k", note: null })
  expect(at({ filter: { kind: "day", day: "2026-11-25" } }).command).toBe("kokumi moved --since 2026-11-25 --budget 2k")
  expect(at({ filter: { kind: "path", path: "/research/beacon-health" } })).toEqual({ command: "kokumi post /research/beacon-health", note: null })
  expect(at({ view: "campaigns", days: 28 }).command).toBe("kokumi campaigns --since 28d")
  expect(at({ view: "agents", days: 28 }).command).toBe("kokumi citations --since 28d")
  expect(at({ view: "privacy" }).command).toBe("kokumi privacy --table")
  expect(at({ healthAlert: true }).command).toBe("kokumi health")
})

test("a path that is not a post, and any source, say there is no direct CLI filter", () => {
  expect(at({ filter: { kind: "path", path: "/about" } })).toEqual({ command: "kokumi moved --since 14d --budget 2k", note: NO_DIRECT_FILTER })
  expect(at({ filter: { kind: "source", source: "google.com" } }).note).toBe(NO_DIRECT_FILTER)
})

test("a filter outranks the view and the alert", () => {
  const day = { kind: "day", day: "2026-11-25" } as const
  expect(at({ view: "agents", healthAlert: true, filter: day }).command).toBe("kokumi moved --since 2026-11-25 --budget 2k")
})

test("odd paths are shell-quoted", () => {
  expect(at({ postPaths: ["/a b's"], filter: { kind: "path", path: "/a b's" } }).command).toBe("kokumi post '/a b'\\''s'")
})

test("every (days, view, filter, alert) state maps to a shipped command with real flags", () => {
  const filters: BoardFilter[] = [
    { kind: "none" },
    { kind: "day", day: "2026-11-25" },
    { kind: "path", path: "/research/beacon-health" },
    { kind: "path", path: "/about" },
    { kind: "source", source: "google.com" },
  ]
  let n = 0
  for (const days of RANGE_DAYS)
    for (const { id: view } of DETAIL_VIEWS)
      for (const filter of filters)
        for (const healthAlert of [false, true]) {
          const out = cliParity({ ...base, days, view, filter, healthAlert })
          assertShipped(out.command)
          expect(out.command).not.toMatch(/[\u2013\u2014]/)
          n++
        }
  expect(n).toBe(RANGE_DAYS.length * DETAIL_VIEWS.length * filters.length * 2)
})
