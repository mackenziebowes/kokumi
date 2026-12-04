import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildJourneysWorkbench, simulateJourneysTrace as sim, type JourneyPresetId } from "./journeys-trace";

const DIR = dirname(fileURLToPath(import.meta.url));
const byId = (id: JourneyPresetId) => buildJourneysWorkbench().presets.find((p) => p.id === id)!;
const simP = (id: JourneyPresetId, day?: string) => { const p = byId(id); return sim({ ...p, presetId: p.id, day: day ?? p.day }); };

describe("buildJourneysWorkbench", () => {
  test("exposes presets and defaults", () => {
    const wb = buildJourneysWorkbench(), f = wb.presets[0]!;
    expect(wb.presets.map((p) => p.id)).toEqual(["docs-to-deploy", "nav-vs-prose", "tool-below-fix", "crawler-noise"]);
    expect(wb.defaults).toEqual({ presetId: "docs-to-deploy", fromPath: f.fromPath, targetPath: f.targetPath, area: f.area, toolName: f.toolName, day: f.day });
    expect(byId("crawler-noise").isCrawler).toBe(true);
  });
});

describe("simulateJourneysTrace", () => {
  test("normalizes paths and emits internal, links, tools, snippets", () => {
    const t = `/deploy/${"a".repeat(220)}`.slice(0, 200);
    const r = sim({ presetId: "custom", fromPath: "docs/quickstart?q=1#s", targetPath: `deploy/${"a".repeat(220)}?r=x#t`, area: "footer", toolName: "ladder", day: "2026-12-04" });
    expect([r.ok, r.linksStatus, r.internalRecorded, r.toolVerdict, r.errorHint]).toEqual([true, 200, true, "ok", null]);
    const i = JSON.parse(r.internalJson) as { from: string; truncated: boolean; internal: { path: string; from_path: string }[] };
    expect([i.from, i.truncated, i.internal[0]!.from_path, i.internal[0]!.path]).toEqual(["2026-11-28", false, "/docs/quickstart", t]);
    const l = JSON.parse(r.linksJson) as { day: string; truncated: boolean; links: Record<string, unknown>[] };
    expect([l.day, l.truncated, l.links.length]).toEqual(["2026-12-04", false, 2]);
    for (const row of l.links) expect([Object.keys(row).sort(), row.component]).toEqual([["area", "component", "kind", "n", "path", "view"], `link:${t}`]);
    expect(r.visitSnippet).toContain(`data-kokumi-event="link:${t}" data-kokumi-area="footer" data-kokumi-kind="seen"`);
    expect(r.visitSnippet).toContain(`window.kokumi?.event("link:${t}", { kind: "clicked", area: "footer" })`);
    for (const s of ['curl -sS -H "Authorization: Bearer $READ_TOKEN"', "/api/v1/internal?days=7", "/api/v1/links?day=2026-12-04", "/api/v1/tools?days=7&tool=ladder"]) expect(r.curlSnippet).toContain(s);
    for (const s of ["https://kokumi.mackenziebowes.com/features/journeys.md", "/api/v1/internal", "/api/v1/links?day=2026-12-04", "/api/v1/tools?days=7"]) expect(r.agentPrompt).toContain(s);
  });

  test("nav-vs-prose splits nav and prose seen vs clicked", () => {
    const { links } = JSON.parse(simP("nav-vs-prose").linksJson) as { links: { area: string; kind: string }[] };
    expect([links.some((x) => x.area === "nav" && x.kind === "seen"), links.some((x) => x.area === "prose" && x.kind === "clicked")]).toEqual([true, true]);
  });

  test("tool-below-fix populates below_fix and x-tool-outcome", () => {
    const r = simP("tool-below-fix");
    const t = JSON.parse(r.toolsJson) as { note: string; calls: { verdict: string; tool: string }[]; below_fix: Record<string, unknown>[] };
    expect([r.toolVerdict, t.calls[0]!.verdict, t.calls[0]!.tool, t.below_fix.length]).toEqual(["below_fix", "below_fix", "php-check", 1]);
    expect(Object.keys(t.below_fix[0]!).sort()).toEqual(["checks", "input", "last_at", "tool"]);
    expect([t.note.includes("x-tool-outcome"), r.visitSnippet.includes("x-tool-outcome")]).toEqual([true, true]);
  });

  test("crawler-noise logs internal, drops links, clears calls", () => {
    const r = simP("crawler-noise");
    const { links } = JSON.parse(r.linksJson) as { links: unknown[] }, { calls } = JSON.parse(r.toolsJson) as { calls: unknown[] };
    expect([r.internalRecorded, links.length, r.toolVerdict, calls.length]).toEqual([true, 0, "none", 0]);
  });

  test("rejects invalid day with 400", () => {
    for (const day of ["", "2026/12/04"]) {
      const r = simP("docs-to-deploy", day);
      expect([r.ok, r.linksStatus, r.badge, r.linksJson]).toEqual([false, 400, "HTTP 400", '{"error":"day must be YYYY-MM-DD"}']);
      expect(r.errorHint).toContain("GET /api/v1/links requires day=YYYY-MM-DD");
    }
  });
});

describe("budgets", () => {
  test("<5000 chars, no em dash or banned tracking class", () => {
    for (const f of ["journeys-trace.ts", "journeys-trace.test.ts"]) {
      const s = readFileSync(join(DIR, f), "utf8");
      expect(s.length, `${f} (${s.length})`).toBeLessThan(5000);
      expect([s.includes("\u2014"), s.includes("uppercase " + "tracking-wide")]).toEqual([false, false]);
      if (f === "journeys-trace.ts") expect(s).not.toContain("node:");
    }
  });
});
