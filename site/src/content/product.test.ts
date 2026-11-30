import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ProductPage } from "../components/product-page";
import { statusLabel } from "../domain/status";
import { featureByKey, features } from "./features";
import { markdownFor } from "./machine";
import { productHypothesis, cueAttrs, cueAttrsFor, cueId, cueSlots } from "./product-hypothesis";
import { productMarkdown } from "./product";

function visible(html: string): string {
  return html.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
}

const hidden = [
  productHypothesis.who.feeling,
  productHypothesis.who.blames,
  productHypothesis.goal.feeling,
  productHypothesis.goal.circumstance,
  productHypothesis.metric.provesWrong,
];

test("product page keeps every registry status", () => {
  const html = visible(renderToStaticMarkup(ProductPage()));
  for (const feature of features) {
    expect(html).toContain(feature.name);
    expect(html).toContain(`data-status="${feature.status}"`);
    expect(html).toContain(statusLabel[feature.status]);
    expect(html).toContain(feature.oneLiner);
    expect(html).toContain(feature.statusNote);
  }
  const scorecard = featureByKey("post-scorecard");
  expect(scorecard.status).toBe("building");
  expect(html).toContain("does not learn posts by crawling a sitemap");
  expect(html).toContain(scorecard.prUrl ?? "");
  expect(html.toLowerCase().includes("pagebook")).toBe(false);
  expect(html.includes("Kokumi sends you a digest")).toBe(false);
  for (const phrase of hidden) expect(html).not.toContain(phrase);
});

test("product markdown is the page twin and hides the hypothesis", () => {
  const text = productMarkdown();
  const scorecard = featureByKey("post-scorecard");
  expect(text).toContain(`Status: ${statusLabel[scorecard.status]}`);
  expect(text).toContain("optional label (post, product, or offer)");
  expect(text).toContain("publish time");
  expect(text).toContain("A page that sends nothing stays a page.");
  expect(text.toLowerCase().includes("pagebook")).toBe(false);
  expect(text).toContain("does not learn posts by crawling a sitemap");
  expect(text).toContain("Hosted Kokumi does not exist");
  expect(markdownFor("/")).not.toContain("How a request is counted");
  for (const phrase of hidden) expect(text).not.toContain(phrase);
});

test("the cue is one swappable block and is not the hypothesis text", () => {
  expect(cueSlots).toContain(productHypothesis.cue);
  expect(productHypothesis.who.assumed).toBe(true);
  expect(productHypothesis.metric.event).toBe("demo_open");
  expect(cueAttrs(productHypothesis.cue)["data-cue"]).toBe(cueId(productHypothesis.cue));
  expect(cueAttrsFor("hero", "hero")["data-cue"]).toBe("product-hero");
  expect(cueAttrsFor("hero", "proof")).toEqual({});
  expect(cueAttrsFor("cta", "cta")["data-track"]).toBe("product-cta");
  const html = renderToStaticMarkup(ProductPage());
  const cues = html.match(/data-cue="[^"]+"/g) ?? [];
  expect(cues).toEqual([`data-cue="${cueId(productHypothesis.cue)}"`]);
  expect(html).toContain(`data-track="${cueId(productHypothesis.cue)}"`);
});
