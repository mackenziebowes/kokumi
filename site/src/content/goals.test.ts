import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { GoalsPage } from "../components/goals-page";
import { findRoundedContainers } from "../domain/css-architecture";
import { findSubFloorFonts } from "../domain/font-floor";
import { buildGoalsWorkbench } from "../domain/goals-workbench";
import { cueAttrs, cueSlots } from "../domain/page-hypothesis";
import { featureByKey } from "./features";
import { goalContractRows, goalsFaqs, goalsLead, goalsMarkdown, goalsPath, goalsRelated } from "./goals";
import { goalsCue, goalsHypothesis } from "./goals-hypothesis";
import { routeByPath } from "./routes";

const hidden = [
  goalsHypothesis.who.feeling,
  goalsHypothesis.who.blames,
  goalsHypothesis.goal.feeling,
  goalsHypothesis.goal.circumstance,
  goalsHypothesis.metric.provesWrong,
];

test("goals feature and route are live", () => {
  const f = featureByKey("goals");
  expect(f.status).toBe("live");
  expect(f.path).toBe(goalsPath);
  const r = routeByPath(goalsPath);
  expect(r?.kind).toBe("page");
  expect(r?.indexable).toBe(true);
});

test("hypothesis picks proof cue, stays hidden, and page meets layout guards", () => {
  expect(cueSlots).toContain(goalsHypothesis.cue);
  expect(goalsHypothesis.who.assumed).toBe(true);
  expect(goalsHypothesis.cue).toBe("proof");
  expect(goalsCue("proof")).toEqual(cueAttrs("goals", "proof", "proof"));
  expect(goalsCue("hero")).toEqual({});

  const html = renderToStaticMarkup(GoalsPage({ data: buildGoalsWorkbench() }));
  expect(html.match(/data-cue="[^"]+"/g) ?? []).toEqual(['data-cue="goals-proof"']);
  for (const s of [
    'data-track="goals-proof"',
    'data-kokumi-event="demo_open"',
    'data-kokumi-event="deploy_click"',
    "font-heading",
    "telemetry-num",
    "<table",
    "<details",
    '<dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">',
  ]) {
    expect(html).toContain(s);
  }
  expect(html).not.toContain("\u2014");
  expect(html).not.toContain("uppercase tracking-wide");
  expect(findSubFloorFonts(html, "goals-page")).toEqual([]);
  expect(findRoundedContainers(html, "goals-page")).toEqual([]);
  for (const phrase of hidden) expect(html).not.toContain(phrase);
});

test("markdown twin and source files respect copy and size contracts", () => {
  const md = goalsMarkdown();
  expect(md).toContain(goalsLead);
  for (const row of goalContractRows) {
    expect(md).toContain(row.mode);
    expect(md).toContain(row.trigger);
    expect(md).toContain(row.outcome);
  }
  for (const faq of goalsFaqs) {
    expect(md).toContain(faq.q);
    expect(md).toContain(faq.a);
  }
  for (const phrase of hidden) expect(md).not.toContain(phrase);
  for (const link of goalsRelated) expect(routeByPath(link.href)?.path).toBe(link.href);

  const siteSrc = resolve(import.meta.dir, "..");
  const bans = ["\u2014", "backdrop-" + "blur-", "<fe" + "Turbulence", "client:" + "load"];
  for (const rel of [
    "domain/goals-compiler.ts",
    "domain/goals-workbench.ts",
    "components/goals-workbench.tsx",
    "components/goals-page.tsx",
    "content/goals.ts",
    "content/goals-hypothesis.ts",
    "pages/features/goals.astro",
    "pages/features/goals.md.ts",
    "content/goals.test.ts",
  ]) {
    const src = readFileSync(resolve(siteSrc, rel), "utf8");
    expect(src.length, rel).toBeLessThan(5000);
    for (const ban of bans) expect(src, rel).not.toContain(ban);
    expect(findRoundedContainers(src, rel)).toEqual([]);
    expect(findSubFloorFonts(src, rel)).toEqual([]);
  }
});
