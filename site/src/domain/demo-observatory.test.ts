import { expect, test } from "bun:test";
import { loadDemoSnapshot } from "./demo-fixture";
import {
  buildDemoCliJson,
  computeWindowStats,
  demoBoardInitial,
  parseDemoQuery,
  reduceDemoBoard,
} from "./demo-observatory";

test("demo board state machine transitions cleanly", () => {
  const s1 = reduceDemoBoard(demoBoardInitial, { type: "setWindow", days: 7 });
  expect(s1.windowDays).toBe(7);
  expect(s1.tab).toBe("overview");

  const s2 = reduceDemoBoard(s1, { type: "setTab", tab: "agents" });
  expect(s2.windowDays).toBe(7);
  expect(s2.tab).toBe("agents");
});

test("parseDemoQuery resolves valid window and tab query params", () => {
  expect(parseDemoQuery("?win=7&tab=posts")).toEqual({ windowDays: 7, tab: "posts" });
  expect(parseDemoQuery("?win=99&tab=bad")).toEqual({});
});

test("computeWindowStats and buildDemoCliJson derive grounded fixture stats", () => {
  const snap = loadDemoSnapshot();
  const stats = computeWindowStats(snap.windows[14]);
  expect(stats.peakDay).toBe("2026-11-28");
  expect(stats.peakCount).toBe(344);
  expect(stats.median).toBeGreaterThan(0);

  const json = buildDemoCliJson(snap, 14);
  const parsed = JSON.parse(json);
  expect(parsed.window).toBe("14d");
  expect(parsed.people_beacon.peak.day).toBe("2026-11-28");
  expect(parsed.edge_14d.verified_agents).toBe(snap.verifiedAgents14d);
  expect(json.includes("\u2014")).toBe(false);
});
