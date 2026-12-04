import { expect, test } from "bun:test";
import {
  STEERING_CHIPS,
  currentBeat,
  parseThreadParam,
  reducePhase1,
  type ExplainerBeatIndex,
  type ExplainerThread,
} from "./phase1-explainer";

const THREADS: readonly ExplainerThread[] = ["overview", "launch", "agent", "privacy", "team"];
const BEATS: readonly ExplainerBeatIndex[] = [0, 1, 2];
const BANNED = [
  "\u2014",
  ".md twins",
  "88% BLIND",
  "geo_hits",
  "load shedding",
  "Deploy free on your Cloudflare",
];

test("parseThreadParam accepts valid threads and falls back to overview", () => {
  for (const thread of THREADS) {
    expect(parseThreadParam(thread)).toBe(thread);
  }
  expect(parseThreadParam(null)).toBe("overview");
  expect(parseThreadParam("")).toBe("overview");
  expect(parseThreadParam("unknown")).toBe("overview");
  expect(parseThreadParam("LAUNCH")).toBe("overview");
});

test("reducePhase1 handles next, prev, steer, and reset across all threads", () => {
  const initial = { thread: "overview" as const, beat: 0 as const };

  const b1 = reducePhase1(initial, { type: "next" });
  expect(b1).toEqual({ thread: "overview", beat: 1 });

  const b2 = reducePhase1(b1, { type: "next" });
  expect(b2).toEqual({ thread: "overview", beat: 2 });

  expect(reducePhase1(b2, { type: "next" })).toEqual({ thread: "overview", beat: 2 });
  expect(reducePhase1(b2, { type: "prev" })).toEqual({ thread: "overview", beat: 1 });
  expect(reducePhase1(b1, { type: "prev" })).toEqual({ thread: "overview", beat: 0 });
  expect(reducePhase1(initial, { type: "prev" })).toEqual({ thread: "overview", beat: 0 });

  expect(reducePhase1(b2, { type: "steer", thread: "overview" })).toEqual(initial);

  for (const chip of STEERING_CHIPS) {
    const s1 = reducePhase1(initial, { type: "steer", thread: chip.thread });
    expect(s1).toEqual({ thread: chip.thread, beat: 1 });

    const s2 = reducePhase1(s1, { type: "next" });
    expect(s2).toEqual({ thread: chip.thread, beat: 2 });
    expect(reducePhase1(s2, { type: "next" })).toEqual({ thread: chip.thread, beat: 2 });
    expect(reducePhase1(s2, { type: "prev" })).toEqual({ thread: chip.thread, beat: 1 });
    expect(reducePhase1(s1, { type: "prev" })).toEqual(initial);
    expect(reducePhase1(s2, { type: "reset" })).toEqual(initial);
  }
});

test("every beat obeys length, em-dash, and banned-phrase contracts", () => {
  const beat0 = currentBeat({ thread: "overview", beat: 0 });
  expect(beat0.headline).toBe("Know who actually read your site, human or AI.");
  expect(beat0.body).toBe(
    "Dark traffic splits cleanly into real human readers and verified AI crawlers. No cookie banners, and one live board shared with your coding agent.",
  );
  expect(beat0.nextLabel).toBe("Next: how it stays honest");
  expect(beat0.choreography).toBe("split");

  for (const thread of THREADS) {
    for (const beat of BEATS) {
      const b = currentBeat({ thread, beat });
      expect(b.headline.length, `${thread}[${beat}] headline`).toBeLessThanOrEqual(58);
      expect(b.body.length, `${thread}[${beat}] body`).toBeLessThanOrEqual(155);
      for (const bad of BANNED) {
        expect(b.headline).not.toContain(bad);
        expect(b.body).not.toContain(bad);
        expect(b.nextLabel).not.toContain(bad);
      }
      if (beat === 2) {
        expect(b.nextLabel.toLowerCase()).not.toContain("deploy");
        expect(b.nextLabel.toLowerCase()).not.toContain("demo");
      }
    }
  }
});
