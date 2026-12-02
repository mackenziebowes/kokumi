import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { PrivacyPage } from "../components/privacy-page";
import { cueAttrs, cueAttrsFor, cueId, cueSlots, privacyHypothesis } from "./privacy-hypothesis";
import {
  claimSentence,
  privacyClaims,
  privacyForget,
  privacyMarkdown,
  privacyRows,
  privacySplit,
} from "./privacy";

const hidden = [
  privacyHypothesis.who.feeling,
  privacyHypothesis.who.blames,
  privacyHypothesis.goal.feeling,
  privacyHypothesis.goal.circumstance,
  privacyHypothesis.metric.provesWrong,
];

test("the privacy page shows the split, not a slogan", () => {
  const edge = privacyRows.find((row) => row.name === "Edge counts");
  const views = privacyRows.find((row) => row.name === "Reader views");
  expect(edge?.omits).toContain("No IP");
  expect(edge?.omits).toContain("no user-agent text");
  expect(edge?.omits).toContain("no cookie");
  expect(edge?.omits).toContain("no id");
  expect(views?.keeps).toContain("daily UTC rotating");
  expect(views?.keeps).toContain("RAW_IP_OPT_IN=true");
  expect(views?.omits).toContain("zero raw IP by default");
  expect(privacySplit).toContain("A reader can be forgotten");
  expect(privacyForget).toContain("forget-reader");
  expect(claimSentence(privacyClaims[0]!)).toBe('"No cookies" is true.');
  expect(claimSentence(privacyClaims[1]!)).toBe('"No raw IP stored by default" is true.');
  expect(claimSentence(privacyClaims[2]!)).toBe('"Banner exemption guaranteed automatically everywhere" is not true.');
  const serializedRows = JSON.stringify(privacyRows);
  expect(serializedRows).not.toContain("EU/EEA");
  expect(serializedRows).not.toContain("country rule");
});

test("the privacy markdown twin repeats the same split", () => {
  const markdown = privacyMarkdown();
  expect(markdown).toContain('"No cookies" is true.');
  expect(markdown).toContain('"No raw IP stored by default" is true.');
  expect(markdown).toContain("### Edge counts");
  expect(markdown).toContain("### Reader views");
  expect(markdown).toContain("### Geo totals (geo_hits)");
  expect(markdown).toContain("forget-reader");
  for (const phrase of hidden) expect(markdown).not.toContain(phrase);
});

test("the cue is a swappable variant and the hypothesis is not rendered", () => {
  expect(cueSlots).toContain(privacyHypothesis.cue);
  expect(privacyHypothesis.who.assumed).toBe(true);
  expect(privacyHypothesis.cue).toBe("proof");
  expect(privacyHypothesis.metric.event).toBe("cta_click");
  expect(cueAttrs("proof")).toEqual({ "data-cue": "privacy-proof", "data-track": "privacy-proof" });
  expect(cueAttrs("hero")).toEqual({});
  expect(cueAttrsFor("hero", "hero")["data-cue"]).toBe(cueId("hero"));
  expect(cueAttrsFor("cta", "cta")["data-track"]).toBe("privacy-cta");
  expect(cueAttrsFor("hero", "proof")).toEqual({});
  const html = renderToStaticMarkup(PrivacyPage());
  const cues = html.match(/data-cue="[^"]+"/g) ?? [];
  expect(cues).toEqual([`data-cue="${cueId(privacyHypothesis.cue)}"`]);
  expect(html).toContain(`data-track="${cueId(privacyHypothesis.cue)}"`);
  expect(html).toContain("Read the data docs");
  expect(html).toContain("data-kokumi-event=\"cta_click\"");
  for (const phrase of hidden) expect(html).not.toContain(phrase);
});
