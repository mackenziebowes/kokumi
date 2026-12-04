import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const journeysHypothesis: PageHypothesis = {
  who: {
    visitor: "Developer or publisher auditing page-to-page reading paths, link placement CTR, and proxied tool verdicts without cookies or replay bloat.",
    feeling: "Unsure whether nav vs. prose links actually convert readers or whether crawlers and unverified tool calls are skewing counts.",
    blames: "Session-replay scripts that bloat pages, drop Referer paths, or blur human link clicks together with bot fetches.",
    assumed: true,
  },
  goal: {
    feeling: "Confident that internal_hits, link:/<path> component events, and stripped x-tool-outcome verdicts give exact counts behind a read token.",
    circumstance: "Stepping through the three-plane journey simulator before wiring visit.js data-kokumi-event attributes and Read API queries.",
  },
  cue: "proof",
  metric: {
    event: "deploy_click",
    provesWrong: "Visitors inspect the journey simulator and Read API contract but leave without clicking Deploy.",
  },
};

export function journeysCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("journeys", journeysHypothesis.cue, slot);
}
