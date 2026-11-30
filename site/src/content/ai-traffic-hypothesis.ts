import type { GoalEvent } from "../ports/events";

/** Page data only. The page must not render this object. */
export const cueSlots = ["hero", "proof", "cta"] as const;
export type CueSlot = (typeof cueSlots)[number];

export type PageHypothesis = {
  who: { visitor: string; feeling: string; blames: string; assumed: true };
  goal: { feeling: string; circumstance: string };
  cue: CueSlot;
  metric: { event: GoalEvent; provesWrong: string };
};

export const aiTrafficHypothesis: PageHypothesis = {
  who: {
    visitor: "Publisher who wonders what AI is doing with their work",
    feeling: "Blind and a little uneasy. Their content is being read somewhere they cannot see.",
    blames: "Crawlers never run the page script, so the work looks scraped and referral traffic stays at zero.",
    assumed: true,
  },
  goal: {
    feeling: "Informed and able to act.",
    circumstance: "A verified agent report, and a per-page read versus cited comparison, is what they think will make them sure.",
  },
  cue: "proof",
  metric: {
    event: "demo_open",
    provesWrong: "The proof is seen and demo_open does not follow. Verified counts for one site did not send them to the demo.",
  },
};

export function cueId(slot: CueSlot): string {
  return `ai-traffic-${slot}`;
}

/** data-track is the component name the page script stores. data-cue is the stable cue id. */
export function cueAttrsFor(active: CueSlot, slot: CueSlot): Record<string, string> {
  if (active !== slot) return {};
  const id = cueId(slot);
  return { "data-cue": id, "data-track": id };
}

export function cueAttrs(slot: CueSlot): Record<string, string> {
  return cueAttrsFor(aiTrafficHypothesis.cue, slot);
}
