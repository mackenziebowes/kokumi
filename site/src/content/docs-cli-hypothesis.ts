import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const docsCliHypothesis: PageHypothesis = {
  who: {
    visitor: "Developer or AI coding assistant checking how to install and query Kokumi from the terminal.",
    feeling: "Skeptical that another analytics CLI is clean enough for unattended crons and smaller models.",
    blames: "CLIs that print prose, leak secrets, or break on prompt injection in referrer strings.",
    assumed: true,
  },
  goal: {
    feeling: "Ready to run one JSON command or hand one Markdown skill file to an assistant.",
    circumstance: "Generating the read or onboarding skill straight from `kokumi describe`.",
  },
  cue: "proof",
  metric: {
    event: "github_click",
    provesWrong: "Visitors read the command table and leave without copying or building the CLI.",
  },
};

export function docsCliCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("docs-cli", docsCliHypothesis.cue, slot);
}
