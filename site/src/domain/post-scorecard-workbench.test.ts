import { describe, expect, test } from "bun:test";
import { allPageCopy } from "../content/page-copy";
import { featuresPostScorecardPage } from "../content/pages/features-post-scorecard";
import {
  checkpointContractRows,
  postScorecardCliSnippet,
  postScorecardFaqs,
  postScorecardKeyFacts,
  postScorecardLead,
  postScorecardMarkdown,
  postScorecardMetaSnippet,
  postScorecardPath,
  postScorecardRelated,
} from "../content/post-scorecard";
import { postScorecardCue, postScorecardHypothesis } from "../content/post-scorecard-hypothesis";
import { loadDemoSnapshot } from "./demo-fixture";
import { buildScorecardWorkbench } from "./post-scorecard-workbench";

const EM = "\u2014";

describe("buildScorecardWorkbench", () => {
  test("matches loadDemoSnapshot posts plus undated example", () => {
    const snap = loadDemoSnapshot();
    const wb = buildScorecardWorkbench();
    expect(wb.from).toBe(snap.from);
    expect(wb.until).toBe(snap.windows[14].until);
    expect(wb.siteDailyMedian).toBe(155);
    expect(wb.entries).toHaveLength(snap.posts.length + 1);

    const real = wb.entries.filter((e) => !e.isExample);
    expect(real).toHaveLength(snap.posts.length);
    for (let i = 0; i < snap.posts.length; i += 1) {
      const src = snap.posts[i]!;
      const entry = real[i]!;
      expect(entry.path).toBe(src.path);
      expect(entry.title).toBe(src.title);
      expect(entry.label).toBe(src.label);
      expect(entry.publishedAt).toBe(src.publishedAt);
      expect(entry.people14d).toBe(src.people14d);
      expect(entry.cliCommand).toBe(`kokumi post ${src.path} --site main --json`);
      expect(entry.metaSnippet).toContain(`<meta name="kokumi:label" content="${src.label}">`);
      expect(entry.metaSnippet).toContain('<meta name="kokumi:publishedAt"');
      expect(entry.metaSnippet).toContain(`<meta name="kokumi:title" content="${src.title}">`);
      const cli = JSON.parse(entry.cliJson) as Record<string, unknown>;
      expect(cli.path).toEqual({ untrusted: src.path, truncated: false });
      expect(cli.title).toEqual({ untrusted: src.title, truncated: false });
      expect(cli.site_daily_median).toBe(155);
      expect(String(cli.meaning)).toContain("Site median is 155/day;");
    }
  });

  test("covers all four checkpoint states and undated example", () => {
    const wb = buildScorecardWorkbench();
    const states = new Set(wb.entries.flatMap((e) => e.checkpoints.map((c) => c.state)));
    expect(states).toEqual(new Set(["counted", "pending", "outside", "undated"]));

    const ex = wb.entries.find((e) => e.id === "undated-example")!;
    expect(ex.isExample).toBe(true);
    expect(ex.path).toBe("/notes/draft-post");
    expect(ex.metaSnippet).not.toContain("kokumi:publishedAt");
    expect(ex.checkpoints.every((c) => c.state === "undated")).toBe(true);
    const cli = JSON.parse(ex.cliJson) as Record<string, unknown>;
    expect("published_at" in cli).toBe(false);
    expect(cli.meaning).toBe("Site median is 155/day; day1: undated, day7: undated, day30: undated.");
  });
});

describe("post-scorecard content and hypothesis", () => {
  test("exports valid facts, contract rows, hypothesis, and markdown twin", () => {
    expect(postScorecardPath).toBe("/features/post-scorecard");
    expect(postScorecardKeyFacts).toHaveLength(4);
    expect(checkpointContractRows.map((r) => r.state)).toEqual(["counted", "pending", "outside", "undated"]);
    expect(postScorecardFaqs).toHaveLength(3);
    expect(postScorecardRelated.map((r) => r.href)).toEqual([
      "/demo",
      "/docs/cli",
      "/features/campaign-links",
      "/features/dashboard",
    ]);
    expect(postScorecardHypothesis.cue).toBe("proof");
    expect(postScorecardHypothesis.metric.event).toBe("demo_open");
    expect(postScorecardHypothesis.who.assumed).toBe(true);
    expect(postScorecardCue("proof")).toEqual({ "data-cue": "post-scorecard-proof", "data-track": "post-scorecard-proof" });
    expect(postScorecardCue("hero")).toEqual({});

    const md = postScorecardMarkdown();
    expect(md).toContain(postScorecardLead);
    expect(md).toContain("/research/beacon-health");
    expect(md).toContain("/research/content-distribution/tofu-mofu-bofu");
    expect(md).toContain(postScorecardMetaSnippet);
    expect(md).toContain(postScorecardCliSnippet);
    expect(md).not.toContain(EM);
    expect(md).not.toContain("uppercase tracking-wide");

    expect(featuresPostScorecardPage.path).toBe(postScorecardPath);
    expect(allPageCopy).toHaveLength(22);
    expect(allPageCopy).toContain(featuresPostScorecardPage);
  });
});
