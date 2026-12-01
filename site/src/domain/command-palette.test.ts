import { expect, test } from "bun:test";
import { COMMAND_ITEMS } from "../content/command-items";
import { routeByPath } from "../content/routes";
import { filterCommands, groupCommands, paletteInitial, paletteReduce } from "./command-palette";

test("palette state machine transitions cleanly", () => {
  const opened = paletteReduce(paletteInitial, { type: "open" });
  expect(opened.open).toBe(true);
  expect(opened.activeIndex).toBe(0);

  const moved = paletteReduce(opened, { type: "move", delta: -1, count: 5 });
  expect(moved.activeIndex).toBe(4);

  const typed = paletteReduce(moved, { type: "query", query: "privacy" });
  expect(typed.query).toBe("privacy");
  expect(typed.activeIndex).toBe(0);

  const copied = paletteReduce(typed, { type: "copied", id: "cli-report" });
  expect(copied.copiedId).toBe("cli-report");

  const closed = paletteReduce(copied, { type: "close" });
  expect(closed.open).toBe(false);
  expect(closed.query).toBe("");
});

test("filterCommands matches across labels, hints, groups, and keywords", () => {
  expect(filterCommands(COMMAND_ITEMS, "").length).toBe(COMMAND_ITEMS.length);
  const sha = filterCommands(COMMAND_ITEMS, "sha-256");
  expect(sha.map((i) => i.id)).toContain("inspect-privacy-midnight");

  const cli = filterCommands(COMMAND_ITEMS, "cli verified");
  expect(cli.some((i) => i.id === "cli-agents")).toBe(true);

  const buckets = groupCommands(COMMAND_ITEMS);
  expect(buckets.map((b) => b.group)).toEqual(["Inspect", "Navigate", "CLI"]);
});

test("command catalog has valid routes and zero em dashes", () => {
  for (const item of COMMAND_ITEMS) {
    expect(item.label.includes("\u2014")).toBe(false);
    expect(item.hint.includes("\u2014")).toBe(false);
    if (item.action.kind === "navigate") {
      const path = item.action.href.split("?")[0] ?? "";
      expect(routeByPath(path)).toBeDefined();
    }
  }
});
