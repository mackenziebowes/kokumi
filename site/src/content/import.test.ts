import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { findRoundedContainers } from "../domain/css-architecture";
import { findSubFloorFonts } from "../domain/font-floor";
import { cueAttrs, cueSlots } from "../domain/page-hypothesis";
import { featureByKey } from "./features";
import {
  importApiSnippet,
  importCliSnippet,
  importContractRows,
  importFaqs,
  importKeyFacts,
  importLead,
  importMarkdown,
  importPath,
  importRelated,
} from "./import";
import { importCue, importHypothesis } from "./import-hypothesis";
import { routeByPath } from "./routes";

const hidden = [
  importHypothesis.who.feeling,
  importHypothesis.who.blames,
  importHypothesis.goal.feeling,
  importHypothesis.goal.circumstance,
  importHypothesis.metric.provesWrong,
];

test("import feature and route are live", () => {
  const f = featureByKey("import");
  expect(f.status).toBe("live");
  expect(f.path).toBe(importPath);
  const r = routeByPath(importPath);
  expect(r?.kind).toBe("page");
  expect(r?.indexable).toBe(true);
});

test("importHypothesis picks proof cue and cue attrs match", () => {
  expect(cueSlots).toContain(importHypothesis.cue);
  expect(importHypothesis.who.assumed).toBe(true);
  expect(importHypothesis.cue).toBe("proof");
  expect(importHypothesis.metric.event).toBe("deploy_click");
  expect(importCue("proof")).toEqual(cueAttrs("import", "proof", "proof"));
  expect(importCue("hero")).toEqual({});
});

test("importMarkdown covers required headings, contracts, and related links", () => {
  expect(importKeyFacts).toHaveLength(4);
  expect(importContractRows).toHaveLength(5);
  expect(importFaqs).toHaveLength(3);
  expect(importRelated).toHaveLength(4);

  const md = importMarkdown();
  for (const heading of [
    "# Umami and Plausible importer",
    "## Key facts",
    "## Shipped scope",
    "## Simulator presets",
    "## Normalization and replay contract",
    "## CLI import workflow",
    "## Write API endpoint",
    "## Questions",
    "## Related",
  ]) {
    expect(md).toContain(heading);
  }
  expect(md).toContain(importLead);
  expect(md).toContain(importCliSnippet);
  expect(md).toContain(importApiSnippet);
  for (const fact of importKeyFacts) {
    expect(md).toContain(fact.label);
    expect(md).toContain(fact.value);
  }
  for (const row of importContractRows) {
    expect(md).toContain(row.rule);
    expect(md).toContain(row.detail);
    expect(md).toContain(row.guarantee);
  }
  for (const faq of importFaqs) {
    expect(md).toContain(faq.q);
    expect(md).toContain(faq.a);
  }
  for (const phrase of hidden) expect(md).not.toContain(phrase);
  for (const link of importRelated) {
    expect(routeByPath(link.href)?.path).toBe(link.href);
    expect(md).toContain(link.href);
  }
});

test("import content, hypothesis, and test files meet size and style guards", () => {
  const siteSrc = resolve(import.meta.dir, "..");
  const bans = ["\u2014", "uppercase " + "tracking-wide", "backdrop-" + "blur-", "<fe" + "Turbulence", "client:" + "load"];
  for (const rel of [
    "content/import-hypothesis.ts",
    "content/import.ts",
    "content/import.test.ts",
  ]) {
    const src = readFileSync(resolve(siteSrc, rel), "utf8");
    expect(src.length, rel).toBeLessThan(5000);
    for (const ban of bans) expect(src, rel).not.toContain(ban);
    expect(findRoundedContainers(src, rel)).toEqual([]);
    expect(findSubFloorFonts(src, rel)).toEqual([]);
  }
});
