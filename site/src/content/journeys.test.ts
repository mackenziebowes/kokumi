import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { findRoundedContainers } from "../domain/css-architecture";
import { findSubFloorFonts } from "../domain/font-floor";
import { cueAttrs, cueSlots } from "../domain/page-hypothesis";
import { featureByKey } from "./features";
import {
  journeysApiSnippet,
  journeysContractRows,
  journeysFaqs,
  journeysInstrumentSnippet,
  journeysKeyFacts,
  journeysLead,
  journeysMarkdown,
  journeysPath,
  journeysRelated,
} from "./journeys";
import { journeysCue, journeysHypothesis } from "./journeys-hypothesis";
import { routeByPath } from "./routes";

const hidden = [
  journeysHypothesis.who.feeling,
  journeysHypothesis.who.blames,
  journeysHypothesis.goal.feeling,
  journeysHypothesis.goal.circumstance,
  journeysHypothesis.metric.provesWrong,
];

test("journeys feature and route are live", () => {
  const f = featureByKey("journeys");
  expect(f.status).toBe("live");
  expect(f.path).toBe(journeysPath);
  const r = routeByPath(journeysPath);
  expect(r?.kind).toBe("page");
  expect(r?.indexable).toBe(true);
});

test("journeysHypothesis picks proof cue and cue attrs match", () => {
  expect(cueSlots).toContain(journeysHypothesis.cue);
  expect(journeysHypothesis.who.assumed).toBe(true);
  expect(journeysHypothesis.cue).toBe("proof");
  expect(journeysHypothesis.metric.event).toBe("deploy_click");
  expect(journeysCue("proof")).toEqual(cueAttrs("journeys", "proof", "proof"));
  expect(journeysCue("hero")).toEqual({});
});

test("journeysMarkdown covers required headings, contracts, and related links", () => {
  expect(journeysKeyFacts).toHaveLength(4);
  expect(journeysContractRows).toHaveLength(5);
  expect(journeysFaqs).toHaveLength(3);
  expect(journeysRelated).toHaveLength(4);

  const md = journeysMarkdown();
  for (const heading of [
    "# Page to page clicks and tool use",
    "## Key facts",
    "## Shipped scope",
    "## Simulator presets",
    "## Three-plane journey contract",
    "## Link instrumentation",
    "## Read API queries",
    "## Questions",
    "## Related",
  ]) {
    expect(md).toContain(heading);
  }
  expect(md).toContain(journeysLead);
  expect(md).toContain(journeysInstrumentSnippet);
  expect(md).toContain(journeysApiSnippet);
  for (const fact of journeysKeyFacts) {
    expect(md).toContain(fact.label);
    expect(md).toContain(fact.value);
  }
  for (const row of journeysContractRows) {
    expect(md).toContain(row.plane);
    expect(md).toContain(row.endpoint);
    expect(md).toContain(row.table);
    expect(md).toContain(row.detail);
  }
  for (const faq of journeysFaqs) {
    expect(md).toContain(faq.q);
    expect(md).toContain(faq.a);
  }
  for (const phrase of hidden) expect(md).not.toContain(phrase);
  for (const link of journeysRelated) {
    expect(routeByPath(link.href)?.path).toBe(link.href);
    expect(md).toContain(link.href);
  }
});

test("journeys content, hypothesis, and test files meet size and style guards", () => {
  const siteSrc = resolve(import.meta.dir, "..");
  const bans = ["\u2014", "uppercase " + "tracking-wide", "backdrop-" + "blur-", "<fe" + "Turbulence", "client:" + "load"];
  for (const rel of [
    "content/journeys-hypothesis.ts",
    "content/journeys.ts",
    "content/journeys.test.ts",
  ]) {
    const src = readFileSync(resolve(siteSrc, rel), "utf8");
    expect(src.length, rel).toBeLessThan(5000);
    for (const ban of bans) expect(src, rel).not.toContain(ban);
    expect(findRoundedContainers(src, rel)).toEqual([]);
    expect(findSubFloorFonts(src, rel)).toEqual([]);
  }
});
