import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const docsPrivacyHypothesis: PageHypothesis = {
  who: {
    visitor: "Founder, privacy reviewer, or counsel verifying what Kokumi stores and what it leaves out.",
    feeling: "Wary of vague 'privacy-first' claims that hide fingerprinting or shadow IP logs.",
    blames: "Tools that bury data fields inside legal prose instead of naming every SQL column.",
    assumed: true,
  },
  goal: {
    feeling: "Able to verify every stored column directly against the Worker source and D1 schema.",
    circumstance: "Reading the stored-vs-omitted table fed from `privacyRows`.",
  },
  cue: "proof",
  metric: {
    event: "deploy_click",
    provesWrong: "Reviewers finish the ledger and bounce instead of evaluating self-hosting or CLI audit.",
  },
};

export function docsPrivacyCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("docs-privacy", docsPrivacyHypothesis.cue, slot);
}
