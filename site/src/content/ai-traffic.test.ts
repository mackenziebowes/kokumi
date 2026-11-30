import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { AiTrafficPage } from "../components/ai-traffic-page";
import { featureByKey } from "./features";
import { routeByPath } from "./routes";
import { aiTrafficMarkdown, aiTrafficText } from "./ai-traffic-text";
import { aiTrafficHypothesis, cueAttrs, cueAttrsFor, cueId, cueSlots } from "./ai-traffic-hypothesis";
import { aiTrafficLinks } from "./ai-traffic-more";

const hidden = [
  aiTrafficHypothesis.who.feeling,
  aiTrafficHypothesis.who.blames,
  aiTrafficHypothesis.goal.feeling,
  aiTrafficHypothesis.goal.circumstance,
  aiTrafficHypothesis.metric.provesWrong,
];

test("ai traffic stays partly live", () => {
  expect(featureByKey("ai-traffic").status).toBe("partial");
  expect(featureByKey("ai-traffic").statusNote.toLowerCase()).toContain("not built");
});

test("visible copy states the gap and the sample", () => {
  const text = aiTrafficText();
  expect(text).toContain("not built");
  expect(text).toContain("mackenziebowes.com");
  expect(text).toContain("Nov 17 to Nov 30, 2026");
  expect(text).toContain("1,215");
  expect(text).toContain("including search crawlers");
  expect(text).toContain("all audiences");
  expect(text).toContain("Oct 17, 2026");
  expect(text).not.toContain("\u2014");
  for (const phrase of hidden) expect(text).not.toContain(phrase);
  expect(aiTrafficMarkdown()).not.toContain(aiTrafficHypothesis.metric.provesWrong);
});

test("hypothesis picks one swappable cue and is not rendered", () => {
  expect(cueSlots).toContain(aiTrafficHypothesis.cue);
  expect(aiTrafficHypothesis.who.assumed).toBe(true);
  expect(aiTrafficHypothesis.metric.event).toBe("demo_open");
  expect(cueAttrs(aiTrafficHypothesis.cue)["data-cue"]).toBe(cueId(aiTrafficHypothesis.cue));
  expect(cueAttrsFor("hero", "hero")["data-cue"]).toBe("ai-traffic-hero");
  expect(cueAttrsFor("hero", "proof")).toEqual({});
  const html = renderToStaticMarkup(AiTrafficPage());
  const cues = html.match(/data-cue="[^"]+"/g) ?? [];
  expect(cues).toEqual([`data-cue="${cueId(aiTrafficHypothesis.cue)}"`]);
  expect(html).toContain(`data-track="${cueId(aiTrafficHypothesis.cue)}"`);
  for (const phrase of hidden) expect(html).not.toContain(phrase);
  expect(html).toContain("not built");
});

test("related links resolve", () => {
  for (const link of aiTrafficLinks) {
    expect(routeByPath(link.href)?.path).toBe(link.href);
  }
});
