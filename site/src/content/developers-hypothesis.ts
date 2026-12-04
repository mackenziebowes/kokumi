import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const developersHypothesis: PageHypothesis = {
  who: {
    visitor: "Engineer evaluating whether to self-host Kokumi's Rust Worker and D1 schema instead of rolling custom telemetry or adding GA4.",
    feeling: "Skeptical of black-box analytics scripts, staging traffic corrupting production rows, and hidden free-tier surprises.",
    blames: "Opaque third-party tags, leaky client tokens, and analytics tools with undocumented database schemas.",
    assumed: true,
  },
  goal: {
    feeling: "Sure the Worker, 15-table D1 schema, token scopes, and free-plan guardrails are inspectable and safe to deploy.",
    circumstance: "Reviewing the API manifest, host dry-run guard, and CLI handover flow before deploying or opening quickstart.",
  },
  cue: "proof",
  metric: {
    event: "deploy_click",
    provesWrong: "Engineers review the API manifest and boundary table and exit without starting deployment.",
  },
};

export function developersCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("developers", developersHypothesis.cue, slot);
}
