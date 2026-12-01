import { expect, test } from "bun:test";
import { buildDemoCliPayload } from "./demo-cli-json";
import { loadDemoSnapshot } from "./demo-fixture";

test("post scorecards compute exact Day 1, 7, 30 checkpoints for all 5 fixture posts", () => {
  const posts = loadDemoSnapshot().posts;
  expect(posts).toHaveLength(5);

  const beacon = posts.find((p) => p.path === "/research/beacon-health")!;
  expect(beacon.day1).toMatchObject({ state: "counted", day: "2026-11-22", people: 0 });
  expect(beacon.day7).toMatchObject({ state: "counted", day: "2026-11-28", people: 0 });
  expect(beacon.day30).toMatchObject({ state: "outside", relation: "pending" });

  const tofu = posts.find((p) => p.path === "/research/content-distribution/tofu-mofu-bofu")!;
  expect(tofu.day1).toMatchObject({ state: "outside", relation: "before" });
  expect(tofu.day7).toMatchObject({ state: "outside", relation: "before" });
  expect(tofu.day30).toMatchObject({ state: "counted", day: "2026-11-30", people: 3 });

  const survey = posts.find((p) => p.path === "/research/top-ai-agent-harnesses-survey")!;
  expect(survey.day1).toMatchObject({ state: "counted", people: 2 });
  expect(survey.day7).toMatchObject({ state: "counted", people: 2 });
});

test("agents partition verified vs claimed and sum html + twin + llms hits accurately", () => {
  const snap = loadDemoSnapshot();
  const verifiedSum = snap.agents.filter((a) => a.band === "verified").reduce((s, a) => s + a.total, 0);
  const claimedSum = snap.agents.filter((a) => a.band === "claimed").reduce((s, a) => s + a.total, 0);
  expect(verifiedSum).toBe(snap.verifiedAgents14d);
  expect(claimedSum).toBe(snap.claimedAgents14d);
  for (const a of snap.agents) {
    expect(a.pageHits + a.twinHits + a.llmsHits).toBe(a.total);
  }
});

test("CLI JSON payloads use shipped commands, untrusted wrappers, and exit contracts", () => {
  const snap = loadDemoSnapshot();
  const moved = buildDemoCliPayload(snap, 14, "moved");
  expect(moved.command).toBe("kokumi moved --since 14d --budget 2k");
  expect(moved.exitCode).toBe(0);
  const movedJson = JSON.parse(moved.json);
  expect(movedJson.movers[0].page).toEqual({ untrusted: "/", truncated: false });

  const health = buildDemoCliPayload(snap, 14, "health");
  expect(health.command).toBe("kokumi health --site main");
  expect(health.exitCode).toBe(3);

  for (const cmd of ["moved", "agents", "privacy", "health"] as const) {
    const p = buildDemoCliPayload(snap, 7, cmd);
    expect(p.command.includes("kokumi " + "report")).toBe(false);
    expect(p.json.includes("\u2014")).toBe(false);
  }
});
