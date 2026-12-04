import { expect as ex, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup as r } from "react-dom/server";
import { AiTrafficPage as Ai } from "../components/ai-traffic-page";
import { CampaignLinksPage as Cl } from "../components/campaign-links-page";
import { DocPage as Dp } from "../components/doc-page";
import { GoalsPage as Gl } from "../components/goals-page";
import { PostScorecardPage as Ps } from "../components/post-scorecard-page";
import { PricingPage as Pr } from "../components/pricing-page";
import { PrivacyPage as Pv } from "../components/privacy-page";
import { ProductPage as Pd } from "../components/product-page";
import { VsIndexPage as Vs } from "../components/vs-index-page";
import { buildCampaignLinksWorkbench as bC } from "../domain/campaign-links-workbench";
import { docMarkdown as dMd } from "../domain/doc-page";
import { findSubFloorFonts as sub } from "../domain/font-floor";
import { buildGoalsWorkbench as bG } from "../domain/goals-workbench";
import { buildScorecardWorkbench as bS } from "../domain/post-scorecard-workbench";
import { campaignLinksMarkdown as cMd } from "./campaign-links";
import { dashboardFeatureSpec as ds } from "./dashboard-feature";
import { dashboardFeatureCue as dc } from "./dashboard-feature-hypothesis";
import { edgeAnalyticsSpec as es } from "./edge-analytics";
import { edgeAnalyticsCue as ec } from "./edge-analytics-hypothesis";
import { goalsMarkdown as gMd } from "./goals";
import { postScorecardMarkdown as pMd } from "./post-scorecard";
import { vsCue } from "./vs-hypotheses";
import { indexMarkdown as vMd } from "./vs-markdown";

const root = resolve(import.meta.dir, "../..");
const rd = (rel: string) => readFileSync(resolve(root, rel), "utf8");
const EM = "\u2014";
const HK = "## Key facts";
const HQ = "## Questions";
const KF = '<dl class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">';
const has = (h: string, xs: readonly string[], m?: string) => { for (const x of xs) ex(h, m).toContain(x); };
const sh = (p: string, s: string) => s.split(" ").map((x) => `src/pages/${p}${x}.astro`);
const shells = [
  ...sh("", "product pricing vs/index vs/umami vs/plausible vs/google-analytics"),
  ...sh("features/", "ai-traffic edge-analytics dashboard privacy post-scorecard campaign-links goals cli"),
  "src/components/page-main.astro",
];

test("inside astro pages share max-w-5xl and InsideHeader", () => {
  for (const rel of shells) {
    const s = rd(rel);
    has(s, ["max-w-5xl", "<InsideHeader"], rel);
    ex(sub(s, rel)).toEqual([]);
  }
  ex(rd("src/pages/vs/index.astro")).not.toContain("<RouteLists");
  has(rd("src/components/page-main.astro"), ["<KeyFactsStrip", "<PageCopyBlocks copy={copy} hideLead"]);
});

test("Product, Pricing, and VsIndex render scannable grids", () => {
  const p = r(Pd());
  has(p, ["md:grid-cols-2 lg:grid-cols-3", "sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]"]);
  ex(p).not.toContain("flex-wrap items-center gap-2");
  const pr = r(Pr());
  has(pr, ["md:grid-cols-2", "<details", "grid gap-2 sm:grid-cols-2"]);
  const vs = r(Vs({ cue: vsCue.slot, prefix: vsCue.prefix }));
  has(vs, ["md:grid-cols-2", "bg-[var(--washi)] font-mono text-xs text-[var(--sumi-muted)]", "<details", "font-heading"]);
  ex(vs).not.toContain("<h3");
  for (const h of [p, pr, vs]) { ex(h).not.toContain(EM); ex(sub(h, "ssr")).toEqual([]); }
  ex(vMd()).not.toContain(EM);
});

test("feature pages render key facts, FAQ details, and Sora headings", () => {
  for (const s of [es, ds]) { ex(s.keyFacts).toHaveLength(4); ex(s.faqs).toHaveLength(3); }
  const pages = [
    ["edge", r(Dp({ spec: es, cue: ec }))],
    ["dashboard", r(Dp({ spec: ds, cue: dc }))],
    ["ai-traffic", r(Ai())],
    ["post-scorecard", r(Ps({ data: bS() }))],
    ["privacy", r(Pv())],
    ["campaign-links", r(Cl({ data: bC() }))],
    ["goals", r(Gl({ data: bG() }))],
  ] as const;

  for (const [n, html] of pages) {
    has(html, ["<details", "font-heading"], n);
    for (const b of [EM, "uppercase tracking-wide"]) ex(html, n).not.toContain(b);
    ex(sub(html, n)).toEqual([]);
  }
  for (const i of [0, 1, 2, 3, 5, 6]) ex(pages[i][1]).toContain(KF);
  for (const i of [3, 5, 6]) ex(pages[i][1]).toContain("<table");
  has(pages[4][1], ["md:grid-cols-3", "<table", "px-3.5 py-2.5"]);

  for (const s of [es, ds]) {
    const md = dMd(s);
    has(md, [HK, HQ]);
    ex(md).not.toContain(EM);
    for (const f of s.keyFacts ?? []) ex(md).toContain(f.value);
    for (const q of s.faqs ?? []) ex(md).toContain(q.q);
  }
  for (const [md, req] of [
    [pMd(), [HK, "## Checkpoint states", HQ]],
    [cMd(), [HK, "## Redirect and beacon contract", HQ]],
    [gMd(), [HK, "## Goal contract and capture modes", HQ]],
  ] as const) {
    has(md, req);
    ex(md).not.toContain(EM);
  }
});
