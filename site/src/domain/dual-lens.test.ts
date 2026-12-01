import { expect, test } from "bun:test";
import { loadDemoSnapshot } from "./demo-fixture";
import { buildDualLensData, reduceDualLens } from "./dual-lens";

test("dual lens state machine toggles between human and agent", () => {
  expect(reduceDualLens("human", { type: "select", tab: "agent" })).toBe("agent");
  expect(reduceDualLens("agent", { type: "toggle" })).toBe("human");
  expect(reduceDualLens("human", { type: "toggle" })).toBe("agent");
});

test("buildDualLensData derives grounded fixture metrics and operators", () => {
  const data = buildDualLensData(loadDemoSnapshot());
  expect(data.people14d).toBeGreaterThan(0);
  expect(data.verifiedAi14d).toBeGreaterThan(0);
  expect(data.operators.length).toBeGreaterThanOrEqual(3);
  expect(data.operators.some((o) => o.band === "verified")).toBe(true);
  expect(data.operators.some((o) => o.band === "claimed")).toBe(true);
  for (const op of data.operators) {
    expect(op.pct).toBeGreaterThanOrEqual(8);
    expect(op.pct).toBeLessThanOrEqual(100);
  }
  expect(data.sparkPoints.length).toBe(7);
  expect(data.topPostPeople).toBeGreaterThan(0);
  expect(data.cliJson).toContain('"status": "ok"');
  expect(data.cliJson.includes("\u2014")).toBe(false);
});
