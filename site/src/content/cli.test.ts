import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { findRoundedContainers } from "../domain/css-architecture";
import { findSubFloorFonts } from "../domain/font-floor";
import { cueAttrs, cueSlots } from "../domain/page-hypothesis";
import {
  cliCompareRows,
  cliFaqs,
  cliKeyFacts,
  cliLead,
  cliMarkdown,
  cliOnboardSnippet,
  cliPath,
  cliRelated,
  cliScenarioRows,
  cliStandupSnippet,
} from "./cli";
import { cliCue, cliHypothesis } from "./cli-hypothesis";
import { featureByKey } from "./features";
import { routeByPath } from "./routes";

const hidden = [
  cliHypothesis.who.feeling,
  cliHypothesis.who.blames,
  cliHypothesis.goal.feeling,
  cliHypothesis.goal.circumstance,
  cliHypothesis.metric.provesWrong,
];

test("cli feature and route are live", () => {
  const f = featureByKey("cli");
  expect(f.status).toBe("live");
  expect(f.path).toBe(cliPath);
  expect(f.statusNote).toContain("20 live commands in cli/");
  const r = routeByPath("/features/cli");
  expect(r?.kind).toBe("page");
  expect(r?.indexable).toBe(true);
});

test("cliHypothesis picks proof cue and cue attrs match", () => {
  expect(cueSlots).toContain(cliHypothesis.cue);
  expect(cliHypothesis.who.assumed).toBe(true);
  expect(cliHypothesis.cue).toBe("proof");
  expect(cliHypothesis.metric.event).toBe("demo_open");
  expect(cliCue("proof")).toEqual(cueAttrs("cli", "proof", "proof"));
  expect(cliCue("hero")).toEqual({});
});

test("cliMarkdown covers required headings, contracts, and related links", () => {
  expect(cliKeyFacts).toHaveLength(4);
  expect(cliScenarioRows).toHaveLength(4);
  expect(cliCompareRows).toHaveLength(4);
  expect(cliFaqs).toHaveLength(3);
  expect(cliRelated).toHaveLength(4);

  const md = cliMarkdown();
  for (const heading of [
    "# CLI and agent skills",
    "## Key facts",
    "## Shipped scope",
    "## Simulator scenarios",
    "## CLI vs manual alternatives",
    "## Morning agent standup",
    "## Guided onboarding and handover",
    "## Questions",
    "## Related",
  ]) {
    expect(md).toContain(heading);
  }
  expect(md).toContain(cliLead);
  expect(md).toContain(cliStandupSnippet);
  expect(md).toContain(cliOnboardSnippet);
  for (const fact of cliKeyFacts) {
    expect(md).toContain(fact.label);
    expect(md).toContain(fact.value);
  }
  for (const row of cliCompareRows) {
    expect(md).toContain(row.approach);
    expect(md).toContain(row.isolation);
    expect(md).toContain(row.failure);
  }
  for (const faq of cliFaqs) {
    expect(md).toContain(faq.q);
    expect(md).toContain(faq.a);
  }
  for (const phrase of hidden) expect(md).not.toContain(phrase);
  for (const link of cliRelated) {
    expect(routeByPath(link.href)?.path).toBe(link.href);
    expect(md).toContain(link.href);
  }
});

test("cli content and hypothesis files meet size and style guards", () => {
  const siteSrc = resolve(import.meta.dir, "..");
  const bans = ["\u2014", "uppercase " + "tracking-wide", "backdrop-" + "blur-", "<fe" + "Turbulence", "client:" + "load"];
  for (const rel of ["content/cli.ts", "content/cli-hypothesis.ts", "content/cli.test.ts"]) {
    const src = readFileSync(resolve(siteSrc, rel), "utf8");
    expect(src.length, rel).toBeLessThan(5000);
    for (const ban of bans) expect(src, rel).not.toContain(ban);
    expect(findRoundedContainers(src, rel)).toEqual([]);
    expect(findSubFloorFonts(src, rel)).toEqual([]);
  }
});
