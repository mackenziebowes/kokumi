import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { findRoundedContainers } from "../domain/css-architecture";
import { findSubFloorFonts } from "../domain/font-floor";
import { cueAttrs, cueSlots } from "../domain/page-hypothesis";
import {
  dataHealthApiSnippet,
  dataHealthCliSnippet,
  dataHealthContractRows,
  dataHealthFaqs,
  dataHealthKeyFacts,
  dataHealthLead,
  dataHealthMarkdown,
  dataHealthPath,
  dataHealthRelated,
} from "./data-health";
import { dataHealthCue, dataHealthHypothesis } from "./data-health-hypothesis";
import { featureByKey } from "./features";
import { routeByPath } from "./routes";

const hidden = [
  dataHealthHypothesis.who.feeling,
  dataHealthHypothesis.who.blames,
  dataHealthHypothesis.goal.feeling,
  dataHealthHypothesis.goal.circumstance,
  dataHealthHypothesis.metric.provesWrong,
];

test("data-health feature and route are live", () => {
  const f = featureByKey("data-health");
  expect(f.status).toBe("live");
  expect(f.path).toBe(dataHealthPath);
  const r = routeByPath(dataHealthPath);
  expect(r?.kind).toBe("page");
  expect(r?.indexable).toBe(true);
});

test("dataHealthHypothesis picks proof cue and cue attrs match", () => {
  expect(cueSlots).toContain(dataHealthHypothesis.cue);
  expect(dataHealthHypothesis.who.assumed).toBe(true);
  expect(dataHealthHypothesis.cue).toBe("proof");
  expect(dataHealthHypothesis.metric.event).toBe("demo_open");
  expect(dataHealthCue("proof")).toEqual(cueAttrs("data-health", "proof", "proof"));
  expect(dataHealthCue("hero")).toEqual({});
});

test("dataHealthMarkdown covers required headings, contracts, and related links", () => {
  expect(dataHealthKeyFacts).toHaveLength(4);
  expect(dataHealthContractRows).toHaveLength(5);
  expect(dataHealthFaqs).toHaveLength(3);
  expect(dataHealthRelated).toHaveLength(4);

  const md = dataHealthMarkdown();
  for (const heading of [
    "# Data health alerts",
    "## Key facts",
    "## Shipped scope",
    "## Simulator presets",
    "## Precedence and failure contract",
    "## CLI and post-deploy check",
    "## Read API health endpoint",
    "## Questions",
    "## Related",
  ]) {
    expect(md).toContain(heading);
  }
  expect(md).toContain(dataHealthLead);
  expect(md).toContain(dataHealthCliSnippet);
  expect(md).toContain(dataHealthApiSnippet);
  for (const fact of dataHealthKeyFacts) {
    expect(md).toContain(fact.label);
    expect(md).toContain(fact.value);
  }
  for (const row of dataHealthContractRows) {
    expect(md).toContain(row.condition);
    expect(md).toContain(row.state);
    expect(md).toContain(row.exit);
  }
  for (const faq of dataHealthFaqs) {
    expect(md).toContain(faq.q);
    expect(md).toContain(faq.a);
  }
  for (const phrase of hidden) expect(md).not.toContain(phrase);
  for (const link of dataHealthRelated) {
    expect(routeByPath(link.href)?.path).toBe(link.href);
    expect(md).toContain(link.href);
  }
});

test("data-health domain, content, and hypothesis files meet size and style guards", () => {
  const siteSrc = resolve(import.meta.dir, "..");
  const bans = ["\u2014", "uppercase " + "tracking-wide", "backdrop-" + "blur-", "<fe" + "Turbulence", "client:" + "load"];
  for (const rel of [
    "domain/data-health-workbench.ts",
    "domain/data-health-workbench.test.ts",
    "content/data-health.ts",
    "content/data-health-hypothesis.ts",
    "content/data-health.test.ts",
  ]) {
    const src = readFileSync(resolve(siteSrc, rel), "utf8");
    expect(src.length, rel).toBeLessThan(5000);
    for (const ban of bans) expect(src, rel).not.toContain(ban);
    expect(findRoundedContainers(src, rel)).toEqual([]);
    expect(findSubFloorFonts(src, rel)).toEqual([]);
  }
});
