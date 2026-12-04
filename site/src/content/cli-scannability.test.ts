import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CliPage } from "../components/cli-page";
import { CliWorkbench } from "../components/cli-workbench";
import { buildCliWorkbench } from "../domain/cli-workbench";
import { findRoundedContainers } from "../domain/css-architecture";
import { findSubFloorFonts } from "../domain/font-floor";
import { cliMarkdown } from "./cli";
import { cliHypothesis } from "./cli-hypothesis";

const EM = "\u2014";
const EY = "uppercase " + "tracking-wide";
const KF = '<dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">';

test("CliPage and CliWorkbench render scannable grids, basalt panels, and zero banned patterns", () => {
  const data = buildCliWorkbench();
  const pageHtml = renderToStaticMarkup(createElement(CliPage, { data }));
  const wbHtml = renderToStaticMarkup(createElement(CliWorkbench, { data }));

  for (const s of [
    "<details",
    "font-heading",
    "telemetry-num",
    KF,
    "<table",
    "surface-basalt",
    'data-cue="cli-proof"',
    'data-track="cli-proof"',
    'data-kokumi-event="demo_open"',
    'data-kokumi-event="deploy_click"',
  ]) {
    expect(pageHtml).toContain(s);
  }
  for (const s of [
    'aria-label="CLI scenarios"',
    'aria-label="Raw visitor referrer"',
    'aria-label="Token budget"',
    'aria-label="Skill format"',
    'aria-pressed="true"',
    "surface-basalt",
    "Stdout JSON envelope",
    "Dual Skill Contract",
    "Copy",
  ]) {
    expect(wbHtml).toContain(s);
  }
  for (const html of [pageHtml, wbHtml]) {
    expect(html).not.toContain(EM);
    expect(html).not.toContain(EY);
    expect(findSubFloorFonts(html, "cli-ssr")).toEqual([]);
    expect(findRoundedContainers(html, "cli-ssr")).toEqual([]);
  }
  for (const hidden of [
    cliHypothesis.who.feeling,
    cliHypothesis.who.blames,
    cliHypothesis.goal.feeling,
    cliHypothesis.goal.circumstance,
    cliHypothesis.metric.provesWrong,
  ]) {
    expect(pageHtml).not.toContain(hidden);
  }

  const md = cliMarkdown();
  for (const req of ["## Key facts", "## CLI vs manual alternatives", "## Questions"]) {
    expect(md).toContain(req);
  }
  expect(md).not.toContain(EM);
});

test("cli page, workbench, and route files stay under 5000 chars with no style violations", () => {
  const siteSrc = resolve(import.meta.dir, "..");
  const bans = [EM, EY, "backdrop-" + "blur-", "<fe" + "Turbulence", "client:" + "load"];
  for (const rel of [
    "components/cli-workbench.tsx",
    "components/cli-page.tsx",
    "pages/features/cli.astro",
    "pages/features/cli.md.ts",
    "content/cli-scannability.test.ts",
  ]) {
    const src = readFileSync(resolve(siteSrc, rel), "utf8");
    expect(src.length, rel).toBeLessThan(5000);
    for (const ban of bans) expect(src, rel).not.toContain(ban);
    expect(findRoundedContainers(src, rel)).toEqual([]);
    expect(findSubFloorFonts(src, rel)).toEqual([]);
  }
  expect(readFileSync(resolve(siteSrc, "content/scannability.test.ts"), "utf8").length).toBeLessThan(5000);
});
