import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DataHealthPage } from "../components/data-health-page";
import { DataHealthWorkbench } from "../components/data-health-workbench";
import { buildDataHealthWorkbench } from "../domain/data-health-workbench";
import { findRoundedContainers } from "../domain/css-architecture";
import { findSubFloorFonts } from "../domain/font-floor";
import { dataHealthMarkdown } from "./data-health";
import { dataHealthHypothesis } from "./data-health-hypothesis";

const EM = "\u2014";
const EY = "uppercase " + "tracking-wide";
const KF = '<dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">';

test("DataHealthPage and DataHealthWorkbench render scannable grids, basalt panels, and zero banned patterns", () => {
  const data = buildDataHealthWorkbench();
  const pageHtml = renderToStaticMarkup(createElement(DataHealthPage, { data }));
  const wbHtml = renderToStaticMarkup(createElement(DataHealthWorkbench, { data }));

  for (const s of [
    "<details",
    "font-heading",
    "telemetry-num",
    KF,
    "<table",
    "surface-basalt",
    'data-cue="data-health-proof"',
    'data-kokumi-event="demo_open"',
    'data-kokumi-event="deploy_click"',
  ]) {
    expect(pageHtml).toContain(s);
  }
  for (const s of [
    'aria-label="Health scenarios"',
    'aria-label="Browser edge hits"',
    'aria-label="Beacon age"',
    'aria-label="D1 daily writes"',
    'aria-label="Canary and write drops"',
    'aria-pressed="true"',
    "surface-basalt",
    "Dashboard HealthBanner",
    "Worker /api/v1/health",
    "CLI kokumi health",
    "Copy",
  ]) {
    expect(wbHtml).toContain(s);
  }
  for (const html of [pageHtml, wbHtml]) {
    expect(html).not.toContain(EM);
    expect(html).not.toContain(EY);
    expect(findSubFloorFonts(html, "data-health-ssr")).toEqual([]);
    expect(findRoundedContainers(html, "data-health-ssr")).toEqual([]);
  }
  for (const hidden of [
    dataHealthHypothesis.who.feeling,
    dataHealthHypothesis.who.blames,
    dataHealthHypothesis.goal.feeling,
    dataHealthHypothesis.goal.circumstance,
    dataHealthHypothesis.metric.provesWrong,
  ]) {
    expect(pageHtml).not.toContain(hidden);
  }

  const md = dataHealthMarkdown();
  for (const req of ["## Key facts", "## Questions"]) {
    expect(md).toContain(req);
  }
  expect(md).not.toContain(EM);
});

test("data-health page, workbench, and route files stay under 5000 chars with no style violations", () => {
  const siteSrc = resolve(import.meta.dir, "..");
  const bans = [EM, EY, "backdrop-" + "blur-", "<fe" + "Turbulence", "client:" + "load", "flex"];
  for (const rel of [
    "components/data-health-workbench.tsx",
    "components/data-health-page.tsx",
    "pages/features/data-health.astro",
    "pages/features/data-health.md.ts",
    "content/data-health-scannability.test.ts",
  ]) {
    const src = readFileSync(resolve(siteSrc, rel), "utf8");
    expect(src.length, rel).toBeLessThan(5000);
    for (const ban of bans) {
      if (ban === "flex" && rel !== "components/data-health-workbench.tsx") continue;
      expect(src, rel).not.toContain(ban);
    }
    expect(findRoundedContainers(src, rel)).toEqual([]);
    expect(findSubFloorFonts(src, rel)).toEqual([]);
  }
});
