import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { PostScorecardPage } from "../components/post-scorecard-page";
import { findRoundedContainers } from "../domain/css-architecture";
import { findSubFloorFonts } from "../domain/font-floor";
import { cueAttrs, cueSlots } from "../domain/page-hypothesis";
import { buildScorecardWorkbench } from "../domain/post-scorecard-workbench";
import { featureByKey } from "./features";
import {
  checkpointContractRows,
  postScorecardLead,
  postScorecardMarkdown,
  postScorecardPath,
  postScorecardRelated,
} from "./post-scorecard";
import { postScorecardCue, postScorecardHypothesis } from "./post-scorecard-hypothesis";
import { routeByPath } from "./routes";

const hidden = [
  postScorecardHypothesis.who.feeling,
  postScorecardHypothesis.who.blames,
  postScorecardHypothesis.goal.feeling,
  postScorecardHypothesis.goal.circumstance,
  postScorecardHypothesis.metric.provesWrong,
];

test("post scorecard feature and route are live", () => {
  const feature = featureByKey("post-scorecard");
  expect(feature.status).toBe("live");
  expect(feature.path).toBe(postScorecardPath);
  const route = routeByPath(postScorecardPath);
  expect(route?.kind).toBe("page");
  expect(route?.indexable).toBe(true);
});

test("workbench fixture covers all four checkpoint states with valid JSON", () => {
  const data = buildScorecardWorkbench();
  expect(data.entries.length).toBeGreaterThanOrEqual(5);
  const states = new Set(data.entries.flatMap((e) => e.checkpoints.map((c) => c.state)));
  expect(states).toEqual(new Set(["counted", "pending", "outside", "undated"]));
  for (const entry of data.entries) {
    expect(entry.metaSnippet).toContain('meta name="kokumi:label"');
    expect(entry.cliCommand).toContain("kokumi post");
    const parsed = JSON.parse(entry.cliJson) as { checkpoints: unknown[]; site_daily_median: number };
    expect(parsed.checkpoints).toHaveLength(3);
    expect(parsed.site_daily_median).toBe(data.siteDailyMedian);
  }
});

test("hypothesis picks proof cue, stays hidden, and page meets layout guards", () => {
  expect(cueSlots).toContain(postScorecardHypothesis.cue);
  expect(postScorecardHypothesis.who.assumed).toBe(true);
  expect(postScorecardHypothesis.cue).toBe("proof");
  expect(postScorecardHypothesis.metric.event).toBe("demo_open");
  expect(postScorecardCue("proof")).toEqual(cueAttrs("post-scorecard", "proof", "proof"));
  expect(postScorecardCue("hero")).toEqual({});

  const html = renderToStaticMarkup(PostScorecardPage({ data: buildScorecardWorkbench() }));
  const cues = html.match(/data-cue="[^"]+"/g) ?? [];
  expect(cues).toEqual(['data-cue="post-scorecard-proof"']);
  expect(html).toContain('data-track="post-scorecard-proof"');
  expect(html).toContain('data-kokumi-event="demo_open"');
  expect(html).toContain('data-kokumi-event="deploy_click"');
  expect(html).toContain("font-heading");
  expect(html).toContain("telemetry-num");
  expect(html).not.toContain("\u2014");
  expect(html).not.toContain("uppercase tracking-wide");
  expect(findSubFloorFonts(html, "post-scorecard-page")).toEqual([]);
  expect(findRoundedContainers(html, "post-scorecard-page")).toEqual([]);
  for (const phrase of hidden) expect(html).not.toContain(phrase);
});

test("markdown twin and source files respect copy and size contracts", () => {
  const md = postScorecardMarkdown();
  expect(md).toContain(postScorecardLead);
  for (const row of checkpointContractRows) expect(md).toContain(row.state);
  for (const phrase of hidden) expect(md).not.toContain(phrase);
  for (const link of postScorecardRelated) expect(routeByPath(link.href)?.path).toBe(link.href);

  const siteSrc = resolve(import.meta.dir, "..");
  for (const rel of [
    "components/post-scorecard-workbench.tsx",
    "components/post-scorecard-page.tsx",
    "pages/features/post-scorecard.astro",
    "pages/features/post-scorecard.md.ts",
  ]) {
    const src = readFileSync(resolve(siteSrc, rel), "utf8");
    expect(src.length).toBeLessThan(5000);
    expect(src).not.toContain("\u2014");
    expect(src).not.toContain("backdrop-blur-");
    expect(src).not.toContain("<feTurbulence");
    expect(src).not.toContain("client:load");
    expect(findRoundedContainers(src, rel)).toEqual([]);
    expect(findSubFloorFonts(src, rel)).toEqual([]);
  }
});
