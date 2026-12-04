import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const dataHealthHypothesis: PageHypothesis = {
  who: {
    visitor: "Developer or site owner who wants analytics to speak up before a dropped script tag or D1 free-plan cap causes a blind spot.",
    feeling: "Burned by silent tracking outages and anxious that free-tier limits or classifier updates could break counts unnoticed.",
    blames: "Analytics tools that show flat zero lines without distinguishing quiet days from broken beacons or quota exhaustion.",
    assumed: true,
  },
  goal: {
    feeling: "Sure that edge counts, canary checks, D1 limit guards, and exit codes 3 and 5 catch failures on the first check.",
    circumstance: "Testing the outage vs. quiet-site precedence simulator before trying /demo or wiring kokumi health into cron.",
  },
  cue: "proof",
  metric: {
    event: "demo_open",
    provesWrong: "Developers inspect the health simulator and failure contract but leave without opening `/demo`.",
  },
};

export function dataHealthCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("data-health", dataHealthHypothesis.cue, slot);
}
