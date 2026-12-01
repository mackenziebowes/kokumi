import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const docsApiHypothesis: PageHypothesis = {
  who: {
    visitor: "Developer or agent builder inspecting Worker endpoints, scoped tokens, and cap semantics.",
    feeling: "Cautious about undocumented breaking fields, silently truncated responses, or weak token controls.",
    blames: "Analytics APIs with vague rate limits or monolithic admin-only keys.",
    assumed: true,
  },
  goal: {
    feeling: "Certain of every endpoint, scope, and cap flag before writing integration code.",
    circumstance: "Calling `/api/v1/counts`, `/api/v1/health`, or `POST /api/v1/goals` with scoped tokens.",
  },
  cue: "proof",
  metric: {
    event: "github_click",
    provesWrong: "Integrators bounce after reading routes or open issues asking about 5,000-row caps.",
  },
};

export function docsApiCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("docs-api", docsApiHypothesis.cue, slot);
}
