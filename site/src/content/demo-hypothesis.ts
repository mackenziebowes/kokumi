import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const demoHypothesis: PageHypothesis = {
  who: {
    visitor: "Buyer, founder, or AI assistant testing whether Kokumi produces readable numbers before deploying.",
    feeling: "Tired of static marketing screenshots or signup walls just to see an analytics UI.",
    blames: "Products that hide real numbers behind 'book a demo' forms.",
    assumed: true,
  },
  goal: {
    feeling: "Convinced the signal split (people vs verified/claimed agents, direct vs referrer) makes immediate sense.",
    circumstance: "Toggling 7d/14d windows and checking agent + post tabs on `/demo`.",
  },
  cue: "proof",
  metric: {
    event: "deploy_click",
    provesWrong: "Visitors interact with the demo board and never click through to `/docs/self-hosting` or `/docs/quickstart`.",
  },
};

export function demoCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("demo", demoHypothesis.cue, slot);
}
