import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup as render } from "react-dom/server";
import { AiTrafficPage } from "../components/ai-traffic-page";
import { DocPage } from "../components/doc-page";
import { PostScorecardPage } from "../components/post-scorecard-page";
import { PricingPage } from "../components/pricing-page";
import { PrivacyPage } from "../components/privacy-page";
import { ProductPage } from "../components/product-page";
import { VsIndexPage } from "../components/vs-index-page";
import { docMarkdown } from "../domain/doc-page";
import { findSubFloorFonts } from "../domain/font-floor";
import { buildScorecardWorkbench } from "../domain/post-scorecard-workbench";
import { dashboardFeatureSpec } from "./dashboard-feature";
import { dashboardFeatureCue } from "./dashboard-feature-hypothesis";
import { edgeAnalyticsSpec } from "./edge-analytics";
import { edgeAnalyticsCue } from "./edge-analytics-hypothesis";
import { postScorecardMarkdown } from "./post-scorecard";
import { vsCue } from "./vs-hypotheses";
import { indexMarkdown } from "./vs-markdown";

const root = resolve(import.meta.dir, "../..");
const readSite = (rel: string) => readFileSync(resolve(root, rel), "utf8");
const EM = "\u2014";

const insideShells = [
  ...["product", "pricing", "vs/index", "vs/umami", "vs/plausible", "vs/google-analytics", "features/ai-traffic", "features/edge-analytics", "features/dashboard", "features/privacy", "features/post-scorecard"].map((p) => `src/pages/${p}.astro`),
  "src/components/page-main.astro",
];

test("primary inside astro pages share max-w-5xl and InsideHeader", () => {
  for (const rel of insideShells) {
    const src = readSite(rel);
    expect(src, `${rel} max-w-5xl`).toContain("max-w-5xl");
    expect(src, `${rel} InsideHeader`).toContain("<InsideHeader");
    expect(findSubFloorFonts(src, rel)).toEqual([]);
  }
  expect(readSite("src/pages/vs/index.astro")).not.toContain("<RouteLists");
  const pm = readSite("src/components/page-main.astro");
  expect(pm).toContain("<KeyFactsStrip");
  expect(pm).toContain("<PageCopyBlocks copy={copy} hideLead");
});

test("ProductPage, PricingPage, and VsIndexPage render scannable grids without regressions", () => {
  const p = render(ProductPage());
  expect(p).toContain("md:grid-cols-2 lg:grid-cols-3");
  expect(p).toContain("sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]");
  expect(p).not.toContain("flex-wrap items-center gap-2");

  const pr = render(PricingPage());
  expect(pr).toContain("md:grid-cols-2");
  expect(pr).toContain("<details");
  expect(pr).toContain("grid gap-2 sm:grid-cols-2");

  const vs = render(VsIndexPage({ cue: vsCue.slot, prefix: vsCue.prefix }));
  for (const s of ["md:grid-cols-2", "bg-[var(--washi)] font-mono text-xs text-[var(--sumi-muted)]", "<details", "font-heading"]) expect(vs).toContain(s);
  expect(vs).not.toContain("<h3");

  for (const html of [p, pr, vs]) {
    expect(html).not.toContain(EM);
    expect(findSubFloorFonts(html, "ssr")).toEqual([]);
  }
  expect(indexMarkdown()).not.toContain(EM);
});

test("feature pages render key facts or proof strips, FAQ details, and Sora headings", () => {
  for (const s of [edgeAnalyticsSpec, dashboardFeatureSpec]) {
    expect(s.keyFacts).toHaveLength(4);
    expect(s.faqs).toHaveLength(3);
  }

  const pages = [
    ["edge", render(DocPage({ spec: edgeAnalyticsSpec, cue: edgeAnalyticsCue }))],
    ["dashboard", render(DocPage({ spec: dashboardFeatureSpec, cue: dashboardFeatureCue }))],
    ["ai-traffic", render(AiTrafficPage())],
    ["post-scorecard", render(PostScorecardPage({ data: buildScorecardWorkbench() }))],
    ["privacy", render(PrivacyPage())],
  ] as const;

  for (const [name, html] of pages) {
    expect(html, `${name} FAQ`).toContain("<details");
    expect(html, `${name} Sora`).toContain("font-heading");
    expect(html, `${name} em-dash`).not.toContain(EM);
    expect(html, `${name} eyebrow`).not.toContain("uppercase tracking-wide");
    expect(findSubFloorFonts(html, name)).toEqual([]);
  }

  for (const [, html] of pages.slice(0, 4)) expect(html).toContain('<dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">');
  expect(pages[3][1]).toContain("<table");
  for (const s of ["md:grid-cols-3", "<table", "px-3.5 py-2.5"]) expect(pages[4][1]).toContain(s);

  for (const spec of [edgeAnalyticsSpec, dashboardFeatureSpec]) {
    const md = docMarkdown(spec);
    expect(md).toContain("## Key facts");
    expect(md).toContain("## Questions");
    expect(md).not.toContain(EM);
    for (const f of spec.keyFacts ?? []) expect(md).toContain(f.value);
    for (const q of spec.faqs ?? []) expect(md).toContain(q.q);
  }

  const postMd = postScorecardMarkdown();
  for (const s of ["## Key facts", "## Checkpoint states", "## Questions"]) expect(postMd).toContain(s);
  expect(postMd).not.toContain(EM);
});
