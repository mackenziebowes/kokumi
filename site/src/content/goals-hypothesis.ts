import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const goalsHypothesis: PageHypothesis = {
  who: {
    visitor: "Developer, marketer, or site owner wiring conversion goals for forms, signups, thank-you pages, and interactive tools.",
    feeling: "Burned by silent goal misses when query strings vanish at the edge or client scripts fail behind ad blockers.",
    blames: "Tag managers and brittle client-only funnels that drop server submissions or double-count retries.",
    assumed: true,
  },
  goal: {
    feeling: "Assured that every goal kind maps cleanly to D1 storage, strips query traps upfront, and replays idempotently.",
    circumstance: "Testing a preset or fixing a ?sent=1 trap in the workbench before opening /demo or deploying Kokumi.",
  },
  cue: "proof",
  metric: {
    event: "demo_open",
    provesWrong: "Visitors inspect the goals contract workbench and leave without opening `/demo`.",
  },
};

export function goalsCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("goals", goalsHypothesis.cue, slot);
}
