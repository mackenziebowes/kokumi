import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { QuickstartPage } from "../components/quickstart-page";
import { routeByPath } from "./routes";
import { quickstartLead, quickstartPath, quickstartSections, scriptSection } from "./quickstart";
import { cueAttrs, cueAttrsFor, cueId, cueSlots, quickstartHypothesis } from "./quickstart-hypothesis";
import { quickstartMarkdown, quickstartText } from "./quickstart-text";

const hidden = [
  quickstartHypothesis.who.feeling,
  quickstartHypothesis.who.blames,
  quickstartHypothesis.goal.feeling,
  quickstartHypothesis.goal.circumstance,
  quickstartHypothesis.metric.provesWrong,
];

test("quickstart is a script tag plus an optional page record", () => {
  const text = quickstartText();
  expect(text).toContain('<script src="/visit.js" defer></script>');
  expect(text).toContain("dwell");
  expect(text).toContain("scroll");
  expect(text).toContain("post");
  expect(text).toContain("product");
  expect(text).toContain("offer");
  expect(text).toContain("publishedAt");
  expect(text).toContain("Kokumi stores that as its own record");
  expect(text).toContain("A page that sends nothing stays a page.");
  expect(text).toContain("kokumi:publishedAt");
  expect(text).toContain("scored in the CLI and dashboard");
  expect(text).toContain("planned");
  const lower = text.toLowerCase();
  expect(lower.includes("sitemap")).toBe(false);
  expect(lower.includes("pagebook")).toBe(false);
  expect(lower.includes("hosted")).toBe(false);
  expect(text.includes("\u2014")).toBe(false);
  expect(quickstartMarkdown()).toContain("## Add the script");
  for (const phrase of hidden) {
    expect(text.includes(phrase)).toBe(false);
    expect(quickstartMarkdown().includes(phrase)).toBe(false);
  }
});

test("hypothesis picks one swappable cue and is not rendered", () => {
  expect(cueSlots).toContain(quickstartHypothesis.cue);
  expect(quickstartHypothesis.who.assumed).toBe(true);
  expect(quickstartHypothesis.cue).toBe("proof");
  expect(quickstartHypothesis.metric.event).toBe("deploy_click");
  expect(cueAttrs("proof")["data-cue"]).toBe(cueId("proof"));
  expect(cueAttrsFor("hero", "hero")["data-cue"]).toBe("quickstart-hero");
  expect(cueAttrsFor("hero", "proof")).toEqual({});
  const html = renderToStaticMarkup(QuickstartPage());
  const cues = html.match(/data-cue="[^"]+"/g) ?? [];
  expect(cues).toEqual([`data-cue="${cueId(quickstartHypothesis.cue)}"`]);
  expect(html).toContain(`data-track="${cueId(quickstartHypothesis.cue)}"`);
  for (const phrase of hidden) expect(html.includes(phrase)).toBe(false);
  expect(html).toContain("stays a page");
});

test("quickstart links resolve", () => {
  expect(routeByPath(quickstartPath)?.path).toBe(quickstartPath);
  const runs = [quickstartLead, ...scriptSection.paragraphs, ...quickstartSections.flatMap((section) => section.paragraphs)];
  for (const run of runs.flat()) {
    if (typeof run === "string" || !run.href?.startsWith("/")) continue;
    expect(routeByPath(run.href)?.path).toBe(run.href);
  }
});
