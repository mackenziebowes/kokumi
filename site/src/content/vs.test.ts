import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { VsIndexPage } from "../components/vs-index-page";
import { VsPage } from "../components/vs-page";
import { checkedOn } from "../domain/compare";
import { cueAttrs, cueId } from "../domain/page-hypothesis";
import { statusLabel } from "../domain/status";
import { featureByKey } from "./features";
import { gaDoc } from "./vs-ga";
import { comparisonDocs, vsIndex } from "./vs-index";
import { comparisonMarkdown, indexMarkdown } from "./vs-markdown";
import { plausibleDoc } from "./vs-plausible";
import { compareRowIds } from "./vs-shared";
import { umamiDoc } from "./vs-umami";
import { gaCue, gaHypothesis, plausibleCue, plausibleHypothesis, umamiCue, umamiHypothesis, vsCue, vsHypothesis } from "./vs-hypotheses";

const pages = [
  { doc: umamiDoc, cue: umamiCue, hypothesis: umamiHypothesis },
  { doc: plausibleDoc, cue: plausibleCue, hypothesis: plausibleHypothesis },
  { doc: gaDoc, cue: gaCue, hypothesis: gaHypothesis },
];

const hidden = [vsHypothesis, umamiHypothesis, plausibleHypothesis, gaHypothesis].flatMap((item) => [
  item.who.feeling,
  item.who.blames,
  item.goal.feeling,
  item.goal.circumstance,
  item.metric.provesWrong,
]);

const banned = ["Hugging Face", "18X", "22,000", "4 billion", "54 times"];

test("comparison rows share criteria and Kokumi feature keys", () => {
  for (const id of compareRowIds) {
    const rows = comparisonDocs.map((doc) => doc.rows.find((row) => row.id === id));
    expect(rows.every(Boolean)).toBe(true);
    const [first, ...rest] = rows;
    for (const row of rest) {
      expect(row?.criterion).toBe(first?.criterion);
      expect(row?.kokumi.key).toBe(first?.kokumi.key);
    }
  }
});

test("a Kokumi win is Live or Partly live", () => {
  for (const doc of comparisonDocs) {
    for (const row of doc.rows) {
      if (row.edge !== "kokumi") continue;
      const status = featureByKey(row.kokumi.key).status;
      expect(status === "live" || status === "partial").toBe(true);
    }
  }
});

test("pages render registry status, sources, one cue, and no hypothesis", () => {
  const visible = (markup: string) => markup.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  const indexHtml = visible(renderToStaticMarkup(VsIndexPage({ cue: vsCue.slot, prefix: vsCue.prefix })));
  const html = [
    indexHtml,
    ...pages.map((page) => visible(renderToStaticMarkup(VsPage({ doc: page.doc, cue: page.cue.slot, prefix: page.cue.prefix })))),
  ];
  const markdown = [indexMarkdown(), ...pages.map((page) => comparisonMarkdown(page.doc))];
  for (const page of html) {
    expect(page.match(/data-cue="[^"]+"/g)).toHaveLength(1);
    expect(page).toContain(`Checked ${checkedOn}`);
    expect(page).toContain("data-status=\"live\"");
    expect(page).toContain("data-status=\"planned\"");
    expect(page).toContain(statusLabel.live);
    expect(page).toContain(statusLabel.planned);
    expect(page).toContain(statusLabel.deciding);
    expect(page).toContain("Enforced in src/privacy.rs; verified via GET /api/v1/privacy.");
    for (const phrase of hidden) expect(page).not.toContain(phrase);
    for (const phrase of banned) expect(page).not.toContain(phrase);
  }
  for (const text of markdown) {
    expect(text).toContain(`Kokumi (${statusLabel.live}): Each post's day 1, 7 and 30 against your own median.`);
    expect(text).toContain(`Kokumi (${statusLabel.planned})`);
    expect(text).toContain(`Kokumi (${statusLabel.deciding})`);
    expect(text).toContain(checkedOn);
    for (const phrase of hidden) expect(text).not.toContain(phrase);
    for (const phrase of banned) expect(text).not.toContain(phrase);
  }
  expect(indexHtml).toContain('data-cue="vs-proof"');
  expect(indexHtml).toContain(vsIndex.summary);
  const umamiHtml = html[1] ?? "";
  expect(umamiHtml).toContain('data-cue="vs-umami-proof"');
  expect(umamiHtml).toContain("data-kokumi-event=\"demo_open\"");
  expect(umamiHtml).toContain("https://github.com/umami-software/umami/issues/4815");
  const gaHtml = html[3] ?? "";
  expect(gaHtml).toContain("What you give up");
  expect(gaHtml).toContain("data-kokumi-event=\"deploy_click\"");
  expect(gaHtml).toContain("Kokumi drops raw IPs by default");
  for (const page of pages) expect(comparisonMarkdown(page.doc)).toContain("Importer: Live.");
  expect(cueAttrs(umamiCue.prefix, umamiCue.slot, "hero")).toEqual({});
  expect(cueId(gaCue.prefix, gaCue.slot)).toBe("vs-google-analytics-proof");
});
