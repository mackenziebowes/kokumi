import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const importHypothesis: PageHypothesis = {
  who: {
    visitor: "Developer or publisher migrating from Umami or Plausible who wants historical pageviews in D1 without losing URLs or double-counting retries.",
    feeling: "Wary that exporting legacy CSV or JSON files will choke on schema drift, drop referrers, or duplicate counts if a batch fails mid-way.",
    blames: "Importers that mutate remote rows before validating formats, require opaque admin tokens, or silently corrupt totals on retry.",
    assumed: true,
  },
  goal: {
    feeling: "Confident that local normalization, --dry-run batch sizing, and scoped write tokens migrate history cleanly before handover.",
    circumstance: "Testing Umami and Plausible preset payloads in the normalization simulator before deploying Kokumi and running kokumi import.",
  },
  cue: "proof",
  metric: {
    event: "deploy_click",
    provesWrong: "Visitors test the import normalization simulator and contract rules but leave without clicking Deploy.",
  },
};

export function importCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("import", importHypothesis.cue, slot);
}
