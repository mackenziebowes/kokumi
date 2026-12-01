import { expect, test } from "bun:test";
import { loadDemoSnapshot } from "./demo-fixture";
import { buildSignalHorizon, reduceHorizon } from "./signal-horizon";

test("horizon state machine selects and wraps cleanly", () => {
  expect(reduceHorizon(0, 3, { type: "select", index: 2 })).toBe(2);
  expect(reduceHorizon(2, 3, { type: "step", dir: 1 })).toBe(0);
  expect(reduceHorizon(0, 3, { type: "step", dir: -1 })).toBe(2);
});

test("buildSignalHorizon derives 3 real posts with honest pending day 30", () => {
  const items = buildSignalHorizon(loadDemoSnapshot());
  expect(items.length).toBe(3);
  for (const item of items) {
    expect(item.day1).toBeGreaterThan(0);
    expect(item.day7).toBeGreaterThanOrEqual(item.day1);
    expect(item.median7d).toBeGreaterThan(0);
    expect(item.ratioLabel).toContain("median");
    expect(JSON.stringify(item).includes("\u2014")).toBe(false);
  }
  expect(items.some((i) => i.day30 === null)).toBe(true);
  expect(items.some((i) => typeof i.day30 === "number")).toBe(true);
});
