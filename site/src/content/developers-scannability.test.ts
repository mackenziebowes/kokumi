import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DevelopersPage } from "../components/developers-page";
import { DevelopersWorkbench } from "../components/developers-workbench";
import { findRoundedContainers } from "../domain/css-architecture";
import { buildDevelopersWorkbench } from "../domain/developers-workbench";
import { findSubFloorFonts } from "../domain/font-floor";
import { developersMarkdown } from "./developers";
import { developersHypothesis } from "./developers-hypothesis";

const EM = "\u2014";
const EY = "uppercase " + "tracking-wide";
const KF = '<dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">';

test("DevelopersPage and DevelopersWorkbench render scannable grids, basalt panels, and zero banned patterns", () => {
  const data = buildDevelopersWorkbench();
  const pageHtml = renderToStaticMarkup(createElement(DevelopersPage, { data }));
  const wbHtml = renderToStaticMarkup(createElement(DevelopersWorkbench, { data }));

  for (const s of [
    "<details",
    "font-heading",
    "telemetry-num",
    KF,
    "<table",
    "surface-basalt",
    'data-cue="developers-proof"',
    'data-track="developers-proof"',
    'data-kokumi-event="deploy_click"',
    'data-kokumi-event="demo_open"',
    "/docs/api",
    "/features/cli",
  ]) {
    expect(pageHtml).toContain(s);
  }
  for (const s of [
    'aria-label="Developer invariants"',
    'aria-label="Deployment topologies"',
    'aria-label="Free plan usage"',
    'aria-pressed="true"',
    "surface-basalt",
    "Caller / Request",
    "Worker &amp; D1 Contract",
    "Response / Audit Artifact",
    "Copy snippet",
    "Copy agent prompt",
  ]) {
    expect(wbHtml).toContain(s);
  }
  for (const html of [pageHtml, wbHtml]) {
    expect(html).not.toContain(EM);
    expect(html).not.toContain(EY);
    expect(findSubFloorFonts(html, "developers-ssr")).toEqual([]);
    expect(findRoundedContainers(html, "developers-ssr")).toEqual([]);
  }
  for (const hidden of [
    developersHypothesis.who.feeling,
    developersHypothesis.who.blames,
    developersHypothesis.goal.feeling,
    developersHypothesis.goal.circumstance,
    developersHypothesis.metric.provesWrong,
  ]) {
    expect(pageHtml).not.toContain(hidden);
  }

  const md = developersMarkdown();
  for (const req of ["## Key facts", "## Stack comparison", "## Shipped vs planned architecture", "## Questions"]) {
    expect(md).toContain(req);
  }
  expect(md).not.toContain(EM);
});

test("developers page, workbench, and route files stay under 5000 chars with no style violations", () => {
  const siteSrc = resolve(import.meta.dir, "..");
  const bans = [EM, EY, "backdrop-" + "blur-", "<fe" + "Turbulence", "client:" + "load"];
  for (const rel of [
    "components/developers-workbench.tsx",
    "components/developers-page.tsx",
    "pages/solutions/developers.astro",
    "pages/solutions/developers.md.ts",
    "content/real-routes.test.ts",
    "content/developers-scannability.test.ts",
  ]) {
    const src = readFileSync(resolve(siteSrc, rel), "utf8");
    expect(src.length, rel).toBeLessThan(5000);
    for (const ban of bans) expect(src, rel).not.toContain(ban);
    expect(findRoundedContainers(src, rel)).toEqual([]);
    expect(findSubFloorFonts(src, rel)).toEqual([]);
  }
});
