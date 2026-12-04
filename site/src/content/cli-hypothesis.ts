import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const cliHypothesis: PageHypothesis = {
  who: {
    visitor: "Developer or ops engineer deciding whether to let an AI assistant query live site analytics on a schedule.",
    feeling: "Wary of prompt injection in referrer logs, runaway token bills on traffic spikes, and agents holding write credentials.",
    blames: "Unbounded JSON endpoints, raw HTML scrapers, and unscoped tool servers that mix untrusted traffic with secret keys.",
    assumed: true,
  },
  goal: {
    feeling: "Confident that visitor strings stay quarantined, context stays inside --budget, and handover locks writes to 403.",
    circumstance: "Reviewing the safety scenarios and 403 handover contract before opening /demo or reading /docs/cli.",
  },
  cue: "proof",
  metric: {
    event: "demo_open",
    provesWrong: "Visitors inspect the CLI safety proof and leave without opening `/demo`.",
  },
};

export function cliCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("cli", cliHypothesis.cue, slot);
}
