import { expect, test } from "bun:test";
import { loadSovereignQuota } from "../adapters/sovereign-quota";
import { AGENT_HANDOFF_PROMPT, GUARD_LOADS, guardScenario, reduceGuard } from "./sovereign-limits";

test("guard state machine selects and wraps cleanly", () => {
  expect(reduceGuard("quiet", { type: "select", load: "spike" })).toBe("spike");
  expect(reduceGuard("shed", { type: "step", dir: 1 })).toBe("quiet");
  expect(reduceGuard("quiet", { type: "step", dir: -1 })).toBe("shed");
});

test("sovereign quota reads grounded Cloudflare free tier limits", () => {
  const q = loadSovereignQuota();
  expect(q.reqLimit).toBe(100000);
  expect(q.readLimit).toBe(5000000);
  expect(q.writeLimit).toBe(100000);
  expect(q.storageMb).toBe(500);
  for (const load of GUARD_LOADS) {
    const s = guardScenario(load, q);
    expect(s.bill).toBe("$0.00");
    expect(JSON.stringify(s).includes("\u2014")).toBe(false);
  }
  const shed = guardScenario("shed", q);
  expect(shed.status).toBe("BILL CAP · EXIT 5");
  expect(shed.status).toContain("EXIT 5");
  expect(shed.behavior).toContain("No surprise billing on viral spikes");
  expect(shed.behavior).toContain("Paid Workers");
  expect(AGENT_HANDOFF_PROMPT.length).toBeGreaterThan(0);
  expect(AGENT_HANDOFF_PROMPT).toContain("https://kokumi.mackenziebowes.com/docs/quickstart");
  expect(AGENT_HANDOFF_PROMPT).toContain("/go/<channel>/<slug>");
  expect(AGENT_HANDOFF_PROMPT).toContain("kokumi link add x/launch --target / --utm-source x --utm-medium social");
  expect(AGENT_HANDOFF_PROMPT).toContain("kokumi handover");
  expect(AGENT_HANDOFF_PROMPT).toContain("kokumi status --json");
  expect(AGENT_HANDOFF_PROMPT).toContain("kokumi campaigns --json");
  expect(AGENT_HANDOFF_PROMPT.includes("\u2014")).toBe(false);
});
