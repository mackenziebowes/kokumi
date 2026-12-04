import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { CampaignLinksPage } from "../components/campaign-links-page";
import { buildCampaignLinksWorkbench, simulateCampaignTrace } from "../domain/campaign-links-workbench";
import { findRoundedContainers } from "../domain/css-architecture";
import { findSubFloorFonts } from "../domain/font-floor";
import { cueAttrs, cueSlots } from "../domain/page-hypothesis";
import { campaignLinksLead, campaignLinksMarkdown, campaignLinksPath, campaignLinksRelated, redirectContractRows } from "./campaign-links";
import { campaignLinksCue, campaignLinksHypothesis } from "./campaign-links-hypothesis";
import { featureByKey } from "./features";
import { routeByPath } from "./routes";

const hidden = [
  campaignLinksHypothesis.who.feeling,
  campaignLinksHypothesis.who.blames,
  campaignLinksHypothesis.goal.feeling,
  campaignLinksHypothesis.goal.circumstance,
  campaignLinksHypothesis.metric.provesWrong,
];

test("campaign links feature and route are live", () => {
  const f = featureByKey("campaign-links");
  expect(f.status).toBe("live");
  expect(f.path).toBe(campaignLinksPath);
  const r = routeByPath(campaignLinksPath);
  expect(r?.kind).toBe("page");
  expect(r?.indexable).toBe(true);
});

test("workbench fixture covers 4 rows, drop-off flag, organic UTM, and trace simulation", () => {
  const data = buildCampaignLinksWorkbench();
  expect(data.entries).toHaveLength(4);
  expect(data.entries.some((e) => e.flaggedDropOff)).toBe(true);
  expect(data.entries.some((e) => e.status === "archived")).toBe(true);
  expect(data.entries.some((e) => !e.linkKey)).toBe(true);
  for (const e of data.entries) {
    expect(e.cliAddCommand).toContain("kokumi link add");
    expect(e.cliCampaignsCommand).toContain("kokumi campaigns");
    expect(() => JSON.parse(e.cliJson)).not.toThrow();
  }
  const h = simulateCampaignTrace({ channel: "x", slug: "launch", targetPath: "/posts/launch?tab=1#sec", caller: "human" });
  expect(h.valid).toBe(true);
  if (h.valid) {
    expect([h.edgeDelta, h.previewDelta]).toEqual([1, 0]);
    expect(h.location).toContain("_k=x/launch");
    expect(h.scrubbedPath).toBe("/posts/launch?tab=1#sec");
  }
  const b = simulateCampaignTrace({ channel: "x", slug: "launch", targetPath: "/posts/launch", caller: "preview-bot" });
  expect(b.valid && b.edgeDelta === 0 && b.previewDelta === 1).toBe(true);
  expect(simulateCampaignTrace({ channel: "x", slug: "launch", targetPath: "//evil.com", caller: "human" }).valid).toBe(false);
});

test("hypothesis picks proof cue, stays hidden, and page meets layout guards", () => {
  expect(cueSlots).toContain(campaignLinksHypothesis.cue);
  expect(campaignLinksHypothesis.who.assumed).toBe(true);
  expect(campaignLinksHypothesis.cue).toBe("proof");
  expect(campaignLinksCue("proof")).toEqual(cueAttrs("campaign-links", "proof", "proof"));
  expect(campaignLinksCue("hero")).toEqual({});

  const html = renderToStaticMarkup(CampaignLinksPage({ data: buildCampaignLinksWorkbench() }));
  expect(html.match(/data-cue="[^"]+"/g) ?? []).toEqual(['data-cue="campaign-links-proof"']);
  for (const s of ['data-track="campaign-links-proof"', 'data-kokumi-event="demo_open"', 'data-kokumi-event="deploy_click"', "font-heading", "telemetry-num"]) {
    expect(html).toContain(s);
  }
  expect(html).not.toContain("\u2014");
  expect(html).not.toContain("uppercase tracking-wide");
  expect(findSubFloorFonts(html, "campaign-links-page")).toEqual([]);
  expect(findRoundedContainers(html, "campaign-links-page")).toEqual([]);
  for (const phrase of hidden) expect(html).not.toContain(phrase);
});

test("markdown twin and source files respect copy and size contracts", () => {
  const md = campaignLinksMarkdown();
  expect(md).toContain(campaignLinksLead);
  for (const row of redirectContractRows) expect(md).toContain(row.event);
  for (const phrase of hidden) expect(md).not.toContain(phrase);
  for (const link of campaignLinksRelated) expect(routeByPath(link.href)?.path).toBe(link.href);

  const siteSrc = resolve(import.meta.dir, "..");
  for (const rel of [
    "components/campaign-links-workbench.tsx",
    "components/campaign-links-page.tsx",
    "pages/features/campaign-links.astro",
    "pages/features/campaign-links.md.ts",
  ]) {
    const src = readFileSync(resolve(siteSrc, rel), "utf8");
    expect(src.length).toBeLessThan(5000);
    for (const ban of ["\u2014", "backdrop-blur-", "<feTurbulence", "client:load"]) expect(src).not.toContain(ban);
    expect(findRoundedContainers(src, rel)).toEqual([]);
    expect(findSubFloorFonts(src, rel)).toEqual([]);
  }
});
