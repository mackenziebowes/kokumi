import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { AiTrafficPage } from "../components/ai-traffic-page";
import { DocPage } from "../components/doc-page";
import { PricingPage } from "../components/pricing-page";
import { PrivacyPage } from "../components/privacy-page";
import { ProductPage } from "../components/product-page";
import { VsIndexPage } from "../components/vs-index-page";
import { docMarkdown } from "../domain/doc-page";
import { findSubFloorFonts } from "../domain/font-floor";
import { dashboardFeatureSpec } from "./dashboard-feature";
import { dashboardFeatureCue } from "./dashboard-feature-hypothesis";
import { edgeAnalyticsSpec } from "./edge-analytics";
import { edgeAnalyticsCue } from "./edge-analytics-hypothesis";
import { vsCue } from "./vs-hypotheses";
import { indexMarkdown } from "./vs-markdown";

const siteRoot = resolve(import.meta.dir, "../..");
const readSite = (rel: string) => readFileSync(resolve(siteRoot, rel), "utf8");
const EM = "\u2014";

const insideShells = [
  "src/pages/product.astro",
  "src/pages/pricing.astro",
  "src/pages/vs/index.astro",
  "src/pages/vs/umami.astro",
  "src/pages/vs/plausible.astro",
  "src/pages/vs/google-analytics.astro",
  "src/pages/features/ai-traffic.astro",
  "src/pages/features/edge-analytics.astro",
  "src/pages/features/dashboard.astro",
  "src/pages/features/privacy.astro",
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
  const productHtml = renderToStaticMarkup(ProductPage());
  expect(productHtml).toContain("md:grid-cols-2 lg:grid-cols-3");
  expect(productHtml).toContain("sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]");
  expect(productHtml).not.toContain("flex-wrap items-center gap-2");

  const pricingHtml = renderToStaticMarkup(PricingPage());
  expect(pricingHtml).toContain("md:grid-cols-2");
  expect(pricingHtml).toContain("<details");
  expect(pricingHtml).toContain("grid gap-2 sm:grid-cols-2");

  const vsHtml = renderToStaticMarkup(VsIndexPage({ cue: vsCue.slot, prefix: vsCue.prefix }));
  expect(vsHtml).toContain("md:grid-cols-2");
  expect(vsHtml).toContain("bg-[var(--washi)] font-mono text-xs text-[var(--sumi-muted)]");
  expect(vsHtml).toContain("<details");
  expect(vsHtml).toContain("font-heading");
  expect(vsHtml).not.toContain("<h3");

  for (const html of [productHtml, pricingHtml, vsHtml]) {
    expect(html).not.toContain(EM);
    expect(findSubFloorFonts(html, "ssr")).toEqual([]);
  }
  expect(indexMarkdown()).not.toContain(EM);
});

test("feature pages render key facts or proof strips, FAQ details, and Sora headings", () => {
  expect(edgeAnalyticsSpec.keyFacts).toHaveLength(4);
  expect(edgeAnalyticsSpec.faqs).toHaveLength(3);
  expect(dashboardFeatureSpec.keyFacts).toHaveLength(4);
  expect(dashboardFeatureSpec.faqs).toHaveLength(3);

  const pages = [
    ["edge", renderToStaticMarkup(DocPage({ spec: edgeAnalyticsSpec, cue: edgeAnalyticsCue }))],
    ["dashboard", renderToStaticMarkup(DocPage({ spec: dashboardFeatureSpec, cue: dashboardFeatureCue }))],
    ["ai-traffic", renderToStaticMarkup(AiTrafficPage())],
    ["privacy", renderToStaticMarkup(PrivacyPage())],
  ] as const;

  for (const [name, html] of pages) {
    expect(html, `${name} FAQ`).toContain("<details");
    expect(html, `${name} Sora`).toContain("font-heading");
    expect(html, `${name} em-dash`).not.toContain(EM);
    expect(html, `${name} eyebrow`).not.toContain("uppercase tracking-wide");
    expect(findSubFloorFonts(html, name)).toEqual([]);
  }

  for (const [, html] of pages.slice(0, 3)) {
    expect(html).toContain('<dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">');
  }
  expect(pages[3][1]).toContain("md:grid-cols-3");
  expect(pages[3][1]).toContain("<table");
  expect(pages[3][1]).toContain("px-3.5 py-2.5");

  for (const spec of [edgeAnalyticsSpec, dashboardFeatureSpec]) {
    const md = docMarkdown(spec);
    expect(md).toContain("## Key facts");
    expect(md).toContain("## Questions");
    expect(md).not.toContain(EM);
    for (const fact of spec.keyFacts ?? []) expect(md).toContain(fact.value);
    for (const faq of spec.faqs ?? []) expect(md).toContain(faq.q);
  }
});
