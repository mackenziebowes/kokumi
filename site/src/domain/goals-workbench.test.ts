import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildGoalsWorkbench, compileGoalContract, type CaptureMode, type GoalKind, type IdempotencyMode } from "./goals-workbench";

const DIR = dirname(fileURLToPath(import.meta.url));
const FILES = ["goals-compiler.ts", "goals-workbench.ts", "goals-workbench.test.ts"] as const;
const run = (name: string, kind: GoalKind, target: string, capture: CaptureMode, idempotency?: IdempotencyMode, idempotencyKey?: string) =>
  compileGoalContract({ name, kind, target, capture, idempotency, idempotencyKey });

describe("compileGoalContract", () => {
  test("compiles valid contracts across all four capture modes", () => {
    const srv = run("contact_submitted", "component_submitted", "contact_submitted", "server_header");
    expect(srv.valid).toBe(true);
    if (srv.valid) {
      expect([srv.d1Table, srv.readEndpoint]).toEqual(["component_events", "GET /api/v1/goals + GET /api/v1/components"]);
      for (const [f, sub] of [
        [srv.step1Body, "x-kokumi-goal: contact_submitted"], [srv.step2Body, "src/goal_header.rs"], [srv.step2Body, "ctx.wait_until"],
        [srv.step3Body, "not conversion joins"], [srv.cliAddCommand, "kokumi goal add contact_submitted --kind component_submitted --target contact_submitted"],
        [srv.cliAddCommand, "--dry-run"], [srv.curlCommand, "Authorization: Bearer $WRITE_TOKEN"], [srv.curlCommand, "Idempotency-Key:"],
      ] as const) expect(f).toContain(sub);
    }
    const pg = run("waitlist_thanks", "page_reached", "/waitlist/thanks", "beacon_path");
    const ce = run("signup_modal", "component_submitted", "signup_modal", "client_event");
    const tl = run("roi_calc", "tool_used", "roi_calculator", "tool_call");
    expect(pg.valid && [pg.d1Table, pg.readEndpoint, pg.step1Body.includes("POST /api/hit"), pg.step2Body.includes("src/page.rs")]).toEqual(["views", "GET /api/v1/goals + GET /api/v1/views", true, true]);
    expect(ce.valid && [ce.d1Table, ce.step1Body.includes("window.kokumi.event")]).toEqual(["component_events", true]);
    expect(tl.valid && [tl.d1Table, tl.readEndpoint, tl.step1Body.includes("tool_events")]).toEqual(["tool_events", "GET /api/v1/goals + GET /api/v1/tools", true]);
  });

  test("simulates fresh, replay, and conflict idempotency states", () => {
    const [f, r, c] = (["fresh", "replay", "conflict"] as const).map((m) => run("g", "tool_used", "t", "tool_call", m, "k1"));
    expect(f?.valid && [f.writeStatus, f.writeHeaders]).toEqual([200, []]);
    expect(r?.valid && [r.writeStatus, r.writeHeaders]).toEqual([200, ["x-idempotent-replay: true"]]);
    expect(c?.valid && [c.writeStatus, c.writeHeaders, JSON.parse(c.writeResponseJson).error]).toEqual([409, [], "idempotency_conflict"]);
  });

  test("rejects traps, invalid paths, lengths, and header names", () => {
    const trap = run("contact_sent", "page_reached", "/contact?sent=1", "beacon_path");
    expect(trap.valid).toBe(false);
    if (!trap.valid) {
      expect(trap.trapReason).toContain("/api/hit");
      expect(trap.fixes.map((f) => [f.kind, f.capture])).toEqual([["page_reached", "beacon_path"], ["component_submitted", "client_event"], ["component_submitted", "server_header"]]);
      for (const fix of trap.fixes) expect(compileGoalContract(fix).valid).toBe(true);
    }
    const [hash, noSlash, badHdr] = [run("s", "page_reached", "/c#t", "beacon_path"), run("s", "page_reached", "thanks", "beacon_path"), run("contact form!", "component_submitted", "cf", "server_header")];
    expect([!hash.valid && hash.fixes.length, !noSlash.valid && noSlash.fixes[0]?.target, !badHdr.valid && badHdr.suggestedName]).toEqual([3, "/thanks", "contact_form"]);
    for (const a of [["s", "page_reached", "//evil.com", "beacon_path"], [" ", "tool_used", "t", "tool_call"], ["a".repeat(81), "tool_used", "t", "tool_call"], ["g", "tool_used", "a".repeat(201), "tool_call"]] as const)
      expect(run(...a).valid).toBe(false);
  });
});

describe("buildGoalsWorkbench", () => {
  test("builds 4 presets, GET /api/v1/goals JSON, and <5000 char budget", () => {
    const wb = buildGoalsWorkbench();
    expect(wb.presets.map((p) => [p.id, p.badge, !!p.isTrap])).toEqual([
      ["server-header", "x-kokumi-goal", false], ["thanks-page", "page_reached", false], ["tool-call", "tool_used", false], ["query-trap", "Trap: ?sent=1", true],
    ]);
    const reg = JSON.parse(wb.registryJson) as { goals: { name: string }[] };
    expect(reg.goals.map((g) => g.name)).toEqual(["contact_submitted", "waitlist_thanks", "roi_calc"]);
    for (const rel of FILES) {
      const src = readFileSync(join(DIR, rel), "utf8");
      expect(src.length, `${rel} (${src.length})`).toBeLessThan(5000);
      expect(src).not.toContain("\u2014");
      if (rel !== "goals-workbench.test.ts") expect(src).not.toContain("node:");
    }
  });
});
