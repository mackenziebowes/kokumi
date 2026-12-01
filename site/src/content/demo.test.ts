import { expect, test } from "bun:test";
import { demoMarkdown } from "./demo";
import { loadDemoSnapshot } from "../domain/demo-fixture";

test("loadDemoSnapshot extracts 7d and 14d windows, verified agents, and posts", () => {
  const snap = loadDemoSnapshot();
  expect(snap.windows[14].peopleTotal).toBeGreaterThan(snap.windows[7].peopleTotal);
  expect(snap.windows[7].daily.length).toBe(7);
  expect(snap.windows[14].daily.length).toBe(14);
  expect(snap.verifiedAgents14d).toBe(1215);
  expect(snap.claimedAgents14d).toBe(25);
  expect(snap.unconfirmedBrowsers14d).toBe(19689);
  expect(snap.agents.length).toBeGreaterThan(0);
  expect(snap.posts.length).toBe(5);
});

test("demoMarkdown separates verified from quarantined, includes scorecards & shipped CLI", () => {
  const md = demoMarkdown(loadDemoSnapshot());
  expect(md).toContain("## Verified signal");
  expect(md).toContain("## Quarantined edge noise");
  expect(md).toContain("## What moved (14d)");
  expect(md).toContain("## Post scorecards (Day 1 / Day 7 / Day 30)");
  expect(md).toContain("kokumi moved --since 7d --budget 2k");
  expect(md).toContain("kokumi health --site main");
  expect(md.includes("kokumi " + "report")).toBe(false);
  expect(md.includes("\u2014")).toBe(false);
});
