import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as c from "../content/campaign-links";
import { campaignLinksCue, campaignLinksHypothesis } from "../content/campaign-links-hypothesis";
import { allPageCopy } from "../content/page-copy";
import { featuresCampaignLinksPage } from "../content/pages/features-campaign-links";
import { buildCampaignLinksWorkbench, simulateCampaignTrace as trace } from "./campaign-links-workbench";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OWNED = [
  "domain/campaign-links-trace.ts", "domain/campaign-links-workbench.ts", "domain/campaign-links-workbench.test.ts",
  "content/campaign-links.ts", "content/campaign-links-hypothesis.ts", "content/pages/features-campaign-links.ts",
];

describe("buildCampaignLinksWorkbench", () => {
  test("maps 4 rows, drop-off flag, organic row, and CLI JSON", () => {
    const wb = buildCampaignLinksWorkbench(), by = (k: string) => wb.entries.find((e) => e.linkKey === k)!;
    expect([wb.from, wb.to, wb.days, wb.entries.length]).toEqual(["2026-11-17", "2026-11-30", 14, 4]);
    const x = by("x/launch"), ig = by("ig/offer"), org = by("");
    expect([x.status, x.previewBots, x.flaggedDropOff, Math.round(x.landingRate! * 1000) / 10]).toEqual(["active", 9, false, 90.5]);
    expect([ig.flaggedDropOff, ig.landingRate]).toEqual([true, 0.4524]);
    expect([org.status, org.utmSource, org.landingRate, org.flaggedDropOff]).toEqual(["organic", "hackernews", null, false]);
    expect(org.cliAddCommand).toBe("kokumi link add hackernews/show-hn --target /posts/launch --utm-source hackernews --utm-medium referral --utm-campaign show-hn --utm-content top-comment");
    expect(by("nl/dec-1").status).toBe("archived");
    const cli = JSON.parse(x.cliJson) as { schema_version: number; command: string; data: { rows: Record<string, unknown>[] } };
    expect([cli.schema_version, cli.command, cli.data.rows[0]!.link_key, cli.data.rows[0]!.utm_content]).toEqual([1, "campaigns", { untrusted: "x/launch", truncated: false }, { untrusted: "thread-1", truncated: false }]);
  });
});

describe("simulateCampaignTrace", () => {
  test("isolates human vs preview-bot, scrubs _k, and validates inputs", () => {
    const h = trace({ channel: " X ", slug: "Launch", targetPath: "/posts/launch?tab=1#sec", caller: "human" });
    expect(h.valid && [h.shortPath, h.callerHeader, h.edgeDelta, h.previewDelta, h.location, h.scrubbedPath, h.headers]).toEqual(["/go/x/launch", "Mozilla/5.0 AppleWebKit/537.36", 1, 0, "/posts/launch?tab=1&_k=x/launch#sec", "/posts/launch?tab=1#sec", ["Cache-Control: no-store, private", "X-Robots-Tag: noindex"]]);
    const b = trace({ channel: "x", slug: "launch", targetPath: "https://mackenziebowes.com/devlog?v=2#bot", caller: "preview-bot" });
    expect(b.valid && [b.callerHeader, b.edgeDelta, b.previewDelta, b.location, b.scrubbedPath]).toEqual(["Twitterbot/1.0", 0, 1, "https://mackenziebowes.com/devlog?v=2&_k=x/launch#bot", "/devlog?v=2#bot"]);
    for (const [channel, slug, targetPath] of [["x/y", "a", "/p"], ["x", "a", "//evil.com"], ["x", "a", "https://mackenziebowes.com.evil.com/p"]] as const)
      expect(trace({ channel, slug, targetPath, caller: "human" }).valid).toBe(false);
  });
});

describe("campaign-links content, hypothesis, and budgets", () => {
  test("exports hypothesis, markdown twin, page copy, and <5000 char files", () => {
    expect([c.campaignLinksPath, c.campaignLinksKeyFacts.length, c.redirectContractRows.length, c.campaignLinksFaqs.length]).toEqual(["/features/campaign-links", 4, 4, 3]);
    expect(c.campaignLinksRelated.map((r) => r.href)).toEqual(["/demo", "/features/post-scorecard", "/docs/cli", "/features/privacy"]);
    expect([campaignLinksHypothesis.cue, campaignLinksHypothesis.metric.event, campaignLinksHypothesis.who.assumed]).toEqual(["proof", "demo_open", true]);
    expect([campaignLinksCue("proof"), campaignLinksCue("cta")]).toEqual([{ "data-cue": "campaign-links-proof", "data-track": "campaign-links-proof" }, {}]);

    const md = c.campaignLinksMarkdown();
    for (const s of [c.campaignLinksLead, "x/launch", "ig/offer", "nl/dec-1", "(organic utm)", c.campaignLinksCliSnippet, c.campaignLinksApiSnippet]) expect(md).toContain(s);
    expect(featuresCampaignLinksPage.path).toBe(c.campaignLinksPath);
    expect(allPageCopy).toContain(featuresCampaignLinksPage);
    for (const rel of OWNED) {
      const src = readFileSync(join(ROOT, rel), "utf8");
      expect(src.length, `${rel} (${src.length})`).toBeLessThan(5000);
      expect(src).not.toContain("\u2014");
      expect(src).not.toContain("uppercase " + "tracking-wide");
      if (rel.endsWith("trace.ts")) expect(src).not.toContain("node:");
    }
    expect(md).not.toContain("\u2014");
  });
});
