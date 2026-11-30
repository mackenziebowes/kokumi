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

export const privacyHypothesis: PageHypothesis = {
  who: {
    visitor: "Someone choosing analytics for a site, especially a site with readers in the EU.",
    feeling: "Uneasy, and not sure they can trust the tool that is meant to tell them.",
    blames: "Tools that promise no cookies, no personal data, and no consent banner while a reader view still stores an IP.",
    assumed: true,
  },
  goal: {
    feeling: "Confident and in control: they can tell their readers what is kept.",
    circumstance: "A table of what each record stores, including the raw IP, in place of a slogan.",
  },
  cue: "proof",
  metric: {
    event: "cta_click",
    provesWrong: "The table is seen and cta_click on Read the data docs does not follow. The stored-data table did not send them to the docs.",
  },
};

export function cueId(slot: CueSlot): string {
  return `privacy-${slot}`;
}

/** data-track is the component name the page script stores. data-cue is the stable cue id. */
export function cueAttrsFor(active: CueSlot, slot: CueSlot): Record<string, string> {
  if (active !== slot) return {};
  const id = cueId(slot);
  return { "data-cue": id, "data-track": id };
}

export function cueAttrs(slot: CueSlot): Record<string, string> {
  return cueAttrsFor(privacyHypothesis.cue, slot);
}
