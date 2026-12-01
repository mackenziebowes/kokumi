import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const dashboardFeatureHypothesis: PageHypothesis = {
  who: {
    visitor: "Developer or solo founder deciding whether Kokumi includes a readable UI alongside its CLI.",
    feeling: "Looking for a fast daily board without giving a static frontend root API credentials.",
    blames: "Hosted dashboards that lock basic reports behind paywalls or expose keys in browser bundles.",
    assumed: true,
  },
  goal: {
    feeling: "Shown how the local-first MIT dashboard works and able to try the fixture demo now.",
    circumstance: "Clicking through to `/demo` or cloning `dashboard/`.",
  },
  cue: "proof",
  metric: {
    event: "demo_open",
    provesWrong: "Visitors inspect `/features/dashboard` and do not open `/demo`.",
  },
};

export function dashboardFeatureCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("dashboard-feature", dashboardFeatureHypothesis.cue, slot);
}
