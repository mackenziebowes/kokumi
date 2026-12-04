import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JourneysPage } from "../components/journeys-page";
import { JourneysWorkbench } from "../components/journeys-workbench";
import { findRoundedContainers } from "../domain/css-architecture";
import { findSubFloorFonts } from "../domain/font-floor";
import { buildJourneysWorkbench } from "../domain/journeys-trace";
import { journeysMarkdown } from "./journeys";
import { journeysHypothesis } from "./journeys-hypothesis";

const EM = "\u2014";
const EY = "uppercase " + "tracking-wide";
const KF = '<dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">';

test("JourneysPage and JourneysWorkbench render scannable grids, basalt panels, and zero banned patterns", () => {
  const data = buildJourneysWorkbench();
  const pageHtml = renderToStaticMarkup(createElement(JourneysPage, { data }));
  const wbHtml = renderToStaticMarkup(createElement(JourneysWorkbench, { data }));

  for (const s of [
    "<details",
    "font-heading",
    "telemetry-num",
    KF,
    "<table",
    "surface-basalt",
    'data-cue="journeys-proof"',
    'data-kokumi-event="deploy_click"',
    'data-kokumi-event="demo_open"',
  ]) {
    expect(pageHtml).toContain(s);
  }
  for (const s of [
    'aria-label="Journey scenarios"',
    'aria-label="Link area"',
    'aria-label="Proxied tool"',
    'aria-label="from_path"',
    'aria-label="target_path"',
    'aria-label="day (YYYY-MM-DD)"',
    'aria-pressed="true"',
    "surface-basalt",
    "/api/v1/internal",
    "/api/v1/links",
    "/api/v1/tools",
    "visit.js instrumentation",
    "Copy curl",
    "Copy agent prompt",
  ]) {
    expect(wbHtml).toContain(s);
  }
  for (const html of [pageHtml, wbHtml]) {
    expect(html).not.toContain(EM);
    expect(html).not.toContain(EY);
    expect(findSubFloorFonts(html, "journeys-ssr")).toEqual([]);
    expect(findRoundedContainers(html, "journeys-ssr")).toEqual([]);
  }
  for (const hidden of [
    journeysHypothesis.who.feeling,
    journeysHypothesis.who.blames,
    journeysHypothesis.goal.feeling,
    journeysHypothesis.goal.circumstance,
    journeysHypothesis.metric.provesWrong,
  ]) {
    expect(pageHtml).not.toContain(hidden);
  }

  const md = journeysMarkdown();
  for (const req of ["## Key facts", "## Questions"]) {
    expect(md).toContain(req);
  }
  expect(md).not.toContain(EM);
});

test("journeys page, workbench, and route files stay under 5000 chars with no style violations", () => {
  const siteSrc = resolve(import.meta.dir, "..");
  const bans = [EM, EY, "backdrop-" + "blur-", "<fe" + "Turbulence", "client:" + "load", "fl" + "ex"];
  for (const rel of [
    "components/journeys-workbench.tsx",
    "components/journeys-page.tsx",
    "pages/features/journeys.astro",
    "pages/features/journeys.md.ts",
    "content/journeys-scannability.test.ts",
  ]) {
    const src = readFileSync(resolve(siteSrc, rel), "utf8");
    expect(src.length, rel).toBeLessThan(5000);
    for (const ban of bans) {
      expect(src, rel).not.toContain(ban);
    }
    expect(findRoundedContainers(src, rel)).toEqual([]);
    expect(findSubFloorFonts(src, rel)).toEqual([]);
  }
});
