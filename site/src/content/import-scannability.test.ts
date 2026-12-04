import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ImportPage } from "../components/import-page";
import { ImportWorkbench } from "../components/import-workbench";
import { findRoundedContainers } from "../domain/css-architecture";
import { findSubFloorFonts } from "../domain/font-floor";
import { buildImportWorkbench } from "../domain/import-workbench";
import { importMarkdown } from "./import";
import { importHypothesis } from "./import-hypothesis";

const EM = "\u2014";
const EY = "uppercase " + "tracking-wide";
const KF = '<dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">';

test("ImportPage and ImportWorkbench render scannable grids, basalt panels, and zero banned patterns", () => {
  const data = buildImportWorkbench();
  const pageHtml = renderToStaticMarkup(createElement(ImportPage, { data }));
  const wbHtml = renderToStaticMarkup(createElement(ImportWorkbench, { data }));

  for (const s of [
    "<details",
    "font-heading",
    "telemetry-num",
    KF,
    "<table",
    "surface-basalt",
    'data-cue="import-proof"',
    'data-kokumi-event="deploy_click"',
    'data-kokumi-event="demo_open"',
  ]) {
    expect(pageHtml).toContain(s);
  }
  for (const s of [
    'aria-label="Import scenarios"',
    'aria-label="Export source"',
    'aria-label="Execution mode"',
    'aria-label="Export sample input"',
    'aria-pressed="true"',
    "surface-basalt",
    "POST /api/v1/import",
    "CLI kokumi import",
    "Copy CLI",
    "Copy agent prompt",
  ]) {
    expect(wbHtml).toContain(s);
  }
  for (const html of [pageHtml, wbHtml]) {
    expect(html).not.toContain(EM);
    expect(html).not.toContain(EY);
    expect(findSubFloorFonts(html, "import-ssr")).toEqual([]);
    expect(findRoundedContainers(html, "import-ssr")).toEqual([]);
  }
  for (const hidden of [
    importHypothesis.who.feeling,
    importHypothesis.who.blames,
    importHypothesis.goal.feeling,
    importHypothesis.goal.circumstance,
    importHypothesis.metric.provesWrong,
  ]) {
    expect(pageHtml).not.toContain(hidden);
  }

  const md = importMarkdown();
  for (const req of ["## Key facts", "## Questions"]) {
    expect(md).toContain(req);
  }
  expect(md).not.toContain(EM);
});

test("import page, workbench, and route files stay under 5000 chars with no style violations", () => {
  const siteSrc = resolve(import.meta.dir, "..");
  const bans = [EM, EY, "backdrop-" + "blur-", "<fe" + "Turbulence", "client:" + "load", "fl" + "ex"];
  for (const rel of [
    "components/import-workbench.tsx",
    "components/import-page.tsx",
    "pages/features/import.astro",
    "pages/features/import.md.ts",
    "content/import-scannability.test.ts",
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
