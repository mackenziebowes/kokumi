import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup as render } from "react-dom/server";
import { AiTrafficPage } from "../components/ai-traffic-page";
import { CampaignLinksPage } from "../components/campaign-links-page";
import { DocPage } from "../components/doc-page";
import { PostScorecardPage } from "../components/post-scorecard-page";
import { PricingPage } from "../components/pricing-page";
import { PrivacyPage } from "../components/privacy-page";
import { ProductPage } from "../components/product-page";
import { VsIndexPage } from "../components/vs-index-page";
import { buildCampaignLinksWorkbench as bCl } from "../domain/campaign-links-workbench";
import { docMarkdown } from "../domain/doc-page";
import { findSubFloorFonts } from "../domain/font-floor";
import { buildScorecardWorkbench as bSc } from "../domain/post-scorecard-workbench";
import { campaignLinksMarkdown as clMd } from "./campaign-links";
import { dashboardFeatureSpec as ds } from "./dashboard-feature";
import { dashboardFeatureCue as dc } from "./dashboard-feature-hypothesis";
import { edgeAnalyticsSpec as es } from "./edge-analytics";
import { edgeAnalyticsCue as ec } from "./edge-analytics-hypothesis";
import { postScorecardMarkdown as psMd } from "./post-scorecard";
import { vsCue } from "./vs-hypotheses";
import { indexMarkdown } from "./vs-markdown";

const root = resolve(import.meta.dir, "../..");
const rd = (rel: string) => readFileSync(resolve(root, rel), "utf8");
const EM = "\u2014";
const shells = [
  ..."product pricing vs/index vs/umami vs/plausible vs/google-analytics".split(" ").map((p) => `src/pages/${p}.astro`),
  ..."ai-traffic edge-analytics dashboard privacy post-scorecard campaign-links".split(" ").map((f) => `src/pages/features/${f}.astro`),
  "src/components/page-main.astro",
];

test("inside astro pages share max-w-5xl and InsideHeader", () => {
  for (const rel of shells) {
    const s = rd(rel);
    for (const req of ["max-w-5xl", "<InsideHeader"]) expect(s, rel).toContain(req);
    expect(findSubFloorFonts(s, rel)).toEqual([]);
  }
  expect(rd("src/pages/vs/index.astro")).not.toContain("<RouteLists");
  const pm = rd("src/components/page-main.astro");
  for (const x of ["<KeyFactsStrip", "<PageCopyBlocks copy={copy} hideLead"]) expect(pm).toContain(x);
});

test("Product, Pricing, and VsIndex render scannable grids", () => {
  const p = render(ProductPage());
  for (const s of ["md:grid-cols-2 lg:grid-cols-3", "sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]"]) expect(p).toContain(s);
  expect(p).not.toContain("flex-wrap items-center gap-2");
  const pr = render(PricingPage());
  for (const s of ["md:grid-cols-2", "<details", "grid gap-2 sm:grid-cols-2"]) expect(pr).toContain(s);
  const vs = render(VsIndexPage({ cue: vsCue.slot, prefix: vsCue.prefix }));
  for (const s of ["md:grid-cols-2", "bg-[var(--washi)] font-mono text-xs text-[var(--sumi-muted)]", "<details", "font-heading"]) expect(vs).toContain(s);
  expect(vs).not.toContain("<h3");
  for (const h of [p, pr, vs]) { expect(h).not.toContain(EM); expect(findSubFloorFonts(h, "ssr")).toEqual([]); }
  expect(indexMarkdown()).not.toContain(EM);
});

test("feature pages render key facts, FAQ details, and Sora headings", () => {
  for (const s of [es, ds]) { expect(s.keyFacts).toHaveLength(4); expect(s.faqs).toHaveLength(3); }
  const pages = [
    ["edge", render(DocPage({ spec: es, cue: ec }))],
    ["dashboard", render(DocPage({ spec: ds, cue: dc }))],
    ["ai-traffic", render(AiTrafficPage())],
    ["post-scorecard", render(PostScorecardPage({ data: bSc() }))],
    ["privacy", render(PrivacyPage())],
    ["campaign-links", render(CampaignLinksPage({ data: bCl() }))],
  ] as const;

  for (const [n, html] of pages) {
    for (const s of ["<details", "font-heading"]) expect(html, n).toContain(s);
    for (const b of [EM, "uppercase tracking-wide"]) expect(html, n).not.toContain(b);
    expect(findSubFloorFonts(html, n)).toEqual([]);
  }
  for (const i of [0, 1, 2, 3, 5]) expect(pages[i][1]).toContain('<dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">');
  for (const i of [3, 5]) expect(pages[i][1]).toContain("<table");
  for (const s of ["md:grid-cols-3", "<table", "px-3.5 py-2.5"]) expect(pages[4][1]).toContain(s);

  for (const s of [es, ds]) {
    const md = docMarkdown(s);
    for (const h of ["## Key facts", "## Questions"]) expect(md).toContain(h);
    expect(md).not.toContain(EM);
    for (const f of s.keyFacts ?? []) expect(md).toContain(f.value);
    for (const q of s.faqs ?? []) expect(md).toContain(q.q);
  }
  for (const [md, req] of [
    [psMd(), ["## Key facts", "## Checkpoint states", "## Questions"]],
    [clMd(), ["## Key facts", "## Redirect and beacon contract", "## Questions"]],
  ] as const) {
    for (const h of req) expect(md).toContain(h);
    expect(md).not.toContain(EM);
  }
});
