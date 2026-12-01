import { expect, test } from "bun:test";
import { loadSovereignQuota } from "../adapters/sovereign-quota";
import { GUARD_LOADS, guardScenario, reduceGuard } from "./sovereign-limits";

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
  expect(guardScenario("shed", q).status).toContain("EXIT 5");
});
