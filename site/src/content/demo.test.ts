import { expect, test } from "bun:test";
import { demoMarkdown } from "./demo";
import { loadDemoSnapshot } from "../domain/demo-fixture";

test("loadDemoSnapshot extracts 7d and 14d windows, verified agents, and posts", () => {
  const snap = loadDemoSnapshot();
  expect(snap.windows[14].peopleTotal).toBeGreaterThan(snap.windows[7].peopleTotal);
  expect(snap.windows[7].daily.length).toBe(7);
  expect(snap.windows[14].daily.length).toBe(14);
  expect(snap.verifiedAgents14d).toBeGreaterThan(0);
  expect(snap.agents.length).toBeGreaterThan(0);
  expect(snap.posts.length).toBeGreaterThan(0);
});

test("demoMarkdown formats zero-token sample without em dashes", () => {
  const md = demoMarkdown(loadDemoSnapshot());
  expect(md).toContain("Fixture demo");
  expect(md).toContain("/docs/self-hosting");
  expect(md.includes("\u2014")).toBe(false);
});
