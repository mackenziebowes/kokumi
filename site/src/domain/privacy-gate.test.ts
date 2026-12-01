import { expect, test } from "bun:test";
import { GATE_SAMPLES, gateTrace, reduceGate } from "./privacy-gate";

test("privacy gate state machine selects and steps cleanly", () => {
  expect(reduceGate("beacon", { type: "select", sample: "edge" })).toBe("edge");
  expect(reduceGate("beacon", { type: "step", dir: 1 })).toBe("edge");
  expect(reduceGate("midnight", { type: "step", dir: 1 })).toBe("beacon");
  expect(reduceGate("beacon", { type: "step", dir: -1 })).toBe("midnight");
});

test("midnight rotation changes daily key hash completely", () => {
  const today = gateTrace("beacon");
  const tomorrow = gateTrace("midnight");
  expect(today.hashExpr).toContain("7f3a91c0b4e2");
  expect(tomorrow.hashExpr).toContain("3d19e7b2c805");
  expect(today.hashExpr).not.toBe(tomorrow.hashExpr);
});

test("all gate samples drop raw identifiers and contain zero em dashes", () => {
  for (const s of GATE_SAMPLES) {
    const tr = gateTrace(s);
    expect(tr.discarded.length).toBeGreaterThanOrEqual(3);
    expect(tr.storedFields.length).toBeGreaterThanOrEqual(1);
    const joined = JSON.stringify(tr);
    expect(joined.includes("\u2014")).toBe(false);
  }
});
