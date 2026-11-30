import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { PricingPage } from "../components/pricing-page";
import { statusLabel } from "../domain/status";
import { featureByKey } from "./features";
import { cueAttrs, cueAttrsFor, cueId, cueSlots, pricingHypothesis } from "./pricing-hypothesis";
import {
  cloudflareBills,
  hostedAbsent,
  pricingDescription,
  pricingFaqs,
  pricingMarkdown,
  selfHostPrice,
  waitlistCta,
} from "./pricing";
import { site } from "./site";

const hidden = [
  pricingHypothesis.who.visitor,
  pricingHypothesis.who.feeling,
  pricingHypothesis.who.blames,
  pricingHypothesis.goal.feeling,
  pricingHypothesis.goal.circumstance,
  pricingHypothesis.metric.provesWrong,
];

function visible(html: string): string {
  return html.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
}

test("default pricing is free self-host and names no other price", () => {
  expect(site.ctaMode).toBe("selfhost");
  expect(waitlistCta("selfhost")).toBeUndefined();
  expect(waitlistCta("hosted")).toBeUndefined();
  expect(waitlistCta("both")?.href).toBe("/waitlist");
  expect(waitlistCta("waitlist")?.href).toBe("/waitlist");
  const html = visible(renderToStaticMarkup(PricingPage()));
  expect(html).toContain(selfHostPrice);
  expect(html).toContain("MIT");
  expect(html).toContain(hostedAbsent);
  expect(html).toContain(statusLabel[featureByKey("hosted").status]);
  expect(html).toContain("Deploy free on your Cloudflare");
  expect(html).toContain('data-kokumi-event="deploy_click"');
  for (const bill of cloudflareBills) expect(html).toContain(bill.href);
  expect(html.includes("$")).toBe(false);
  expect(html.toLowerCase().includes("per month")).toBe(false);
  expect(html.toLowerCase().includes("waitlist")).toBe(false);
  expect(html.includes("We run it for you.")).toBe(false);
  expect(pricingDescription.includes("$")).toBe(false);
  for (const phrase of hidden) expect(html).not.toContain(phrase);
});

test("the waitlist appears only when the CTA config offers it", () => {
  const off = visible(renderToStaticMarkup(PricingPage({ mode: "selfhost" })));
  const on = visible(renderToStaticMarkup(PricingPage({ mode: "both" })));
  expect(off.toLowerCase().includes("waitlist")).toBe(false);
  expect(on).toContain("Join the hosted waitlist");
  expect(on).toContain('href="/waitlist"');
  expect(on).toContain('data-kokumi-event="waitlist_submit"');
  expect(on.includes("$")).toBe(false);
  const text = pricingMarkdown("both");
  expect(text).toContain("Join the hosted waitlist");
  expect(pricingMarkdown("selfhost").toLowerCase().includes("waitlist")).toBe(false);
  for (const phrase of hidden) {
    expect(text).not.toContain(phrase);
    expect(pricingMarkdown()).not.toContain(phrase);
  }
});

test("the cue is a swappable block and the hypothesis is not rendered", () => {
  expect(cueSlots).toContain(pricingHypothesis.cue);
  expect(pricingHypothesis.who.assumed).toBe(true);
  expect(pricingHypothesis.cue).toBe("proof");
  expect(pricingHypothesis.metric.event).toBe("deploy_click");
  expect(cueAttrs("proof")).toEqual({ "data-cue": "pricing-proof", "data-track": "pricing-proof" });
  expect(cueAttrs("hero")).toEqual({});
  expect(cueAttrsFor("hero", "hero")["data-cue"]).toBe(cueId("hero"));
  expect(cueAttrsFor("cta", "cta")["data-track"]).toBe("pricing-cta");
  expect(cueAttrsFor("hero", "proof")).toEqual({});
  const html = renderToStaticMarkup(PricingPage());
  const cues = html.match(/data-cue="[^"]+"/g) ?? [];
  expect(cues).toEqual([`data-cue="${cueId(pricingHypothesis.cue)}"`]);
  expect(html).toContain(`data-track="${cueId(pricingHypothesis.cue)}"`);
  const faqs = pricingFaqs("selfhost").map((item) => item.q);
  for (const question of faqs) expect(html).toContain(question);
});
