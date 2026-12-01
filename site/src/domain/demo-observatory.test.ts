import { expect, test } from "bun:test";
import { loadDemoSnapshot } from "./demo-fixture";
import {
  computeWindowStats,
  demoBoardInitial,
  deriveDemoWhatMoved,
  filterDemoWindow,
  formatDemoQuery,
  parseDemoQuery,
  reduceDemoBoard,
} from "./demo-observatory";

test("state machine covers window, tabs, cross-filters, toggle-off, and noise mode", () => {
  const s1 = reduceDemoBoard(demoBoardInitial, { type: "setWindow", days: 7 });
  const s2 = reduceDemoBoard(s1, { type: "setTab", tab: "privacy" });
  expect(s2).toEqual({ windowDays: 7, tab: "privacy", filter: { kind: "none" }, noiseMode: "quarantined" });

  const s3 = reduceDemoBoard(s2, { type: "selectDay", day: "2026-11-28" });
  expect(s3.filter).toEqual({ kind: "day", day: "2026-11-28" });
  expect(reduceDemoBoard(s3, { type: "selectDay", day: "2026-11-28" }).filter).toEqual({ kind: "none" });

  const s4 = reduceDemoBoard(s3, { type: "selectPath", path: "/offers" });
  expect(s4.filter).toEqual({ kind: "path", path: "/offers" });
  expect(reduceDemoBoard(s4, { type: "selectPath", path: "/offers" }).filter).toEqual({ kind: "none" });

  const s5 = reduceDemoBoard(s4, { type: "selectSource", source: "Direct" });
  expect(s5.filter).toEqual({ kind: "source", source: "Direct" });
  expect(reduceDemoBoard(s5, { type: "selectSource", source: "Direct" }).filter).toEqual({ kind: "none" });

  expect(reduceDemoBoard(s5, { type: "clearFilter" }).filter).toEqual({ kind: "none" });
  expect(reduceDemoBoard(s5, { type: "setNoiseMode", mode: "naive" }).noiseMode).toBe("naive");
  expect(reduceDemoBoard(s5, { type: "setWindow", days: 14 }).filter).toEqual({ kind: "none" });
});

test("parseDemoQuery and formatDemoQuery handle win and privacy tab", () => {
  expect(parseDemoQuery("?win=7&tab=privacy")).toEqual({ windowDays: 7, tab: "privacy" });
  expect(parseDemoQuery("?win=14&tab=posts")).toEqual({ windowDays: 14, tab: "posts" });
  expect(parseDemoQuery("?win=99&tab=bad")).toEqual({});
  expect(formatDemoQuery({ windowDays: 7, tab: "privacy" })).toBe("?win=7&tab=privacy");
});

test("completed-day math excludes partial trailing day and derives What Moved", () => {
  const snap = loadDemoSnapshot();
  const stats14 = computeWindowStats(snap.windows[14]);
  expect(stats14.partialDay).toBe("2026-11-30");
  expect(stats14.partialCount).toBe(101);
  expect(stats14.median).toBe(155);
  expect(stats14.peakDay).toBe("2026-11-28");
  expect(stats14.peakCount).toBe(344);
  expect(stats14.lowDay).toBe("2026-11-25");
  expect(stats14.lowCount).toBe(22);
  expect(computeWindowStats(snap.windows[7]).median).toBe(146);

  const moved = deriveDemoWhatMoved(snap, 14);
  expect(moved.map((m) => m.id)).toEqual(["peak-day", "top-page", "verified-ai", "beacon-dip"]);
  expect(moved[1]?.label).toBe("/research/top-ai-agent-harnesses-survey");
});

test("filterDemoWindow cross-filters sibling lists cleanly", () => {
  const win = loadDemoSnapshot().windows[14];
  const byDay = filterDemoWindow(win, { kind: "day", day: "2026-11-28" });
  expect(byDay.peopleTotal).toBe(344);
  expect(byDay.topPages.reduce((s, r) => s + r.n, 0)).toBeLessThanOrEqual(344);

  const byPath = filterDemoWindow(win, { kind: "path", path: "/offers" });
  expect(byPath.peopleTotal).toBeGreaterThan(0);
  expect(byPath.daily.reduce((s, d) => s + d.people, 0)).toBe(byPath.peopleTotal);

  const bySrc = filterDemoWindow(win, { kind: "source", source: "Direct" });
  expect(bySrc.peopleTotal).toBeGreaterThan(0);
  expect(bySrc.daily.reduce((s, d) => s + d.people, 0)).toBe(bySrc.peopleTotal);
});
