import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const campaignLinksHypothesis: PageHypothesis = {
  who: {
    visitor: "Indie builder, marketer, or developer sharing links across X, Instagram, newsletters, and communities.",
    feeling: "Frustrated by dark-social referrer stripping, link-preview bots inflating click counts, and mobile webview drop-offs.",
    blames: "Third-party shorteners charging monthly rent and messy UTM query strings that leak attribution on copy-paste.",
    assumed: true,
  },
  goal: {
    feeling: "Confident that first-party /go/<channel>/<slug> links isolate preview bots, scrub _k cleanly, and flag drop-offs.",
    circumstance: "Tracing a redirect in the workbench and opening /demo or /docs/cli to deploy or inspect live rows.",
  },
  cue: "proof",
  metric: {
    event: "demo_open",
    provesWrong: "Visitors inspect the campaign links workbench and leave without opening `/demo`.",
  },
};

export function campaignLinksCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("campaign-links", campaignLinksHypothesis.cue, slot);
}
