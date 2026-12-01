import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const edgeAnalyticsHypothesis: PageHypothesis = {
  who: {
    visitor: "Engineer or technical marketer comparing client-side JS analytics vs edge counting.",
    feeling: "Curious how Kokumi separates humans from AI agents without cookies or blocking scripts.",
    blames: "Traditional JS analytics that miss every LLM crawler and Markdown fetch.",
    assumed: true,
  },
  goal: {
    feeling: "Clear on what happens at the edge vs in the browser beacon.",
    circumstance: "Seeing the four caller bands and IP-list verification model.",
  },
  cue: "proof",
  metric: {
    event: "demo_open",
    provesWrong: "Visitors read the caller breakdown and leave without inspecting `/demo` or `/docs/self-hosting`.",
  },
};

export function edgeAnalyticsCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("edge-analytics", edgeAnalyticsHypothesis.cue, slot);
}
