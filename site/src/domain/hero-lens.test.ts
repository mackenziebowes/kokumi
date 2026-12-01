import { expect, test } from "bun:test";
import { HERO_TRACKS, PINNED_CALLOUT_TRACKS, lensReadout, reduceLens } from "./hero-lens";

test("lens state machine switches between edge and script", () => {
  expect(reduceLens("edge", { type: "select", mode: "script" })).toBe("script");
  expect(reduceLens("script", { type: "toggle" })).toBe("edge");
  expect(reduceLens("edge", { type: "toggle" })).toBe("script");
});

test("lens readout exposes verified AI on edge and blindness in script mode", () => {
  const edge = lensReadout("edge");
  expect(edge.verifiedAi).toBe("1,215");
  expect(edge.mdTwins).toBe("4,713");
  expect(edge.blindNote).toBeNull();

  const script = lensReadout("script");
  expect(script.verifiedAi).toBe("0");
  expect(script.mdTwins).toBe("0");
  expect(script.blindNote).toBe("humans only");
});

test("pinned callout tracks are distinct valid indices", () => {
  const unique = new Set(PINNED_CALLOUT_TRACKS);
  expect(unique.size).toBe(PINNED_CALLOUT_TRACKS.length);
  for (const idx of PINNED_CALLOUT_TRACKS) {
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(idx).toBeLessThan(HERO_TRACKS.length);
  }
});
