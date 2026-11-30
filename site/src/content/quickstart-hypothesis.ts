import type { GoalEvent } from "../ports/events";

/** Page data only. The page must not render this object. Feelings are assumed from the jobs brief. */
export const cueSlots = ["hero", "proof", "cta"] as const;
export type CueSlot = (typeof cueSlots)[number];

export type PageHypothesis = {
  who: { visitor: string; feeling: string; blames: string; assumed: true };
  goal: { feeling: string; circumstance: string };
  cue: CueSlot;
  metric: { event: GoalEvent; provesWrong: string };
};

export const quickstartHypothesis: PageHypothesis = {
  who: {
    visitor: "A developer or self-hoster, often from Umami or Plausible, on the quickstart to get Kokumi running.",
    feeling: "Unsure the install is something they can finish.",
    blames: "The numbers sit in a tool they do not run, and a page script alone misses agents.",
    assumed: true,
  },
  goal: {
    feeling: "In control, on their own Cloudflare account.",
    circumstance: "One script tag on the site they run is the step they think gets them there.",
  },
  cue: "proof",
  metric: {
    event: "deploy_click",
    provesWrong: "The script tag is seen and deploy_click does not follow. The tag was not the signal that they could run it.",
  },
};

export function cueId(slot: CueSlot): string {
  return `quickstart-${slot}`;
}

/** data-track is the component name the page script stores. data-cue is the stable cue id. */
export function cueAttrsFor(active: CueSlot, slot: CueSlot): Record<string, string> {
  if (active !== slot) return {};
  const id = cueId(slot);
  return { "data-cue": id, "data-track": id };
}

export function cueAttrs(slot: CueSlot): Record<string, string> {
  return cueAttrsFor(quickstartHypothesis.cue, slot);
}
