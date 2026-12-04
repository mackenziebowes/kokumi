import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const postScorecardHypothesis: PageHypothesis = {
  who: {
    visitor: "Writer, publisher, or indie builder evaluating whether a new post outperformed their site baseline.",
    feeling: "Tired of guessing from raw pageview totals whether Day 1, Day 7, or Day 30 actually beat normal traffic.",
    blames: "Dashboards that average partial today with finished days or force manual spreadsheet lookbacks.",
    assumed: true,
  },
  goal: {
    feeling: "Able to verify Day 1, Day 7, and Day 30 checkpoints against the site's completed-day median and inspect the live demo.",
    circumstance: "Switching posts in the scorecard workbench and opening `/demo` or `/docs/cli`.",
  },
  cue: "proof",
  metric: {
    event: "demo_open",
    provesWrong: "Visitors inspect the post scorecard workbench and leave without opening `/demo`.",
  },
};

export function postScorecardCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("post-scorecard", postScorecardHypothesis.cue, slot);
}
