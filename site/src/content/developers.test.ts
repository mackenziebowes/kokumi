import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { findRoundedContainers } from "../domain/css-architecture";
import { findSubFloorFonts } from "../domain/font-floor";
import { cueAttrs, cueSlots } from "../domain/page-hypothesis";
import {
  developersApiSnippet,
  developersBoundaryRows,
  developersCompareRows,
  developersDeploySnippet,
  developersFaqs,
  developersKeyFacts,
  developersLead,
  developersMarkdown,
  developersPath,
  developersRelated,
  developersTitle,
} from "./developers";
import { developersCue, developersHypothesis } from "./developers-hypothesis";
import { routeByPath } from "./routes";

const hidden = [
  developersHypothesis.who.feeling,
  developersHypothesis.who.blames,
  developersHypothesis.goal.feeling,
  developersHypothesis.goal.circumstance,
  developersHypothesis.metric.provesWrong,
];

test("developers route is live, indexable, and targets developers audience", () => {
  const r = routeByPath(developersPath);
  expect(r?.kind).toBe("page");
  expect(r?.indexable).toBe(true);
  expect(r?.audience).toBe("developers");
  expect(r?.title).toBe(developersTitle);
});

test("developersHypothesis picks proof cue and cue attrs match", () => {
  expect(cueSlots).toContain(developersHypothesis.cue);
  expect(developersHypothesis.who.assumed).toBe(true);
  expect(developersHypothesis.cue).toBe("proof");
  expect(developersHypothesis.metric.event).toBe("deploy_click");
  expect(developersCue("proof")).toEqual(cueAttrs("developers", "proof", "proof"));
  expect(developersCue("hero")).toEqual({});
});

test("developersMarkdown covers required headings, manifest, and related links", () => {
  expect(developersKeyFacts).toHaveLength(4);
  expect(developersCompareRows).toHaveLength(4);
  expect(developersBoundaryRows).toHaveLength(5);
  expect(developersFaqs).toHaveLength(3);
  expect(developersRelated).toHaveLength(4);

  const md = developersMarkdown();
  for (const heading of [
    "# Developers",
    "## Key facts",
    "## API and schema manifest",
    "## Stack comparison",
    "## Shipped vs planned architecture",
    "## Deploy and verify",
    "## Read API and token scopes",
    "## Questions",
    "## Related",
  ]) {
    expect(md).toContain(heading);
  }
  expect(md).toContain(developersLead);
  expect(md).toContain(developersDeploySnippet);
  expect(md).toContain(developersApiSnippet);
  for (const fact of developersKeyFacts) {
    expect(md).toContain(fact.label);
    expect(md).toContain(fact.value);
  }
  for (const row of developersCompareRows) {
    expect(md).toContain(row.stack);
    expect(md).toContain(row.runtime);
    expect(md).toContain(row.boundary);
  }
  for (const row of developersBoundaryRows) {
    expect(md).toContain(row.capability);
    expect(md).toContain(row.state);
    expect(md).toContain(row.detail);
  }
  for (const faq of developersFaqs) {
    expect(md).toContain(faq.q);
    expect(md).toContain(faq.a);
  }
  for (const phrase of hidden) expect(md).not.toContain(phrase);
  for (const link of developersRelated) {
    const target = routeByPath(link.href);
    expect(target?.kind).toBe("page");
    expect(target?.path).toBe(link.href);
    expect(md).toContain(link.href);
  }
});

test("developers owned files meet size and style guards", () => {
  const siteSrc = resolve(import.meta.dir, "..");
  const bans = ["\u2014", "uppercase " + "tracking-wide", "backdrop-" + "blur-", "<fe" + "Turbulence", "client:" + "load"];
  for (const rel of [
    "content/route-specs.ts",
    "content/pages/solutions-developers.ts",
    "content/developers-hypothesis.ts",
    "content/developers.ts",
    "content/developers.test.ts",
  ]) {
    const src = readFileSync(resolve(siteSrc, rel), "utf8");
    expect(src.length, rel).toBeLessThan(5000);
    for (const ban of bans) expect(src, rel).not.toContain(ban);
    expect(findRoundedContainers(src, rel)).toEqual([]);
    expect(findSubFloorFonts(src, rel)).toEqual([]);
  }
});
