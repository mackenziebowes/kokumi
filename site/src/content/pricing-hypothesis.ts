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

export const pricingHypothesis: PageHypothesis = {
  who: {
    visitor: "A person who will not install analytics until the bill is on the page.",
    feeling: "Wary. They expect a price to appear after the install.",
    blames: "Tools that say free and then meter a plan the page never stated.",
    assumed: true,
  },
  goal: {
    feeling: "Sure of the cost, so they can deploy or leave.",
    circumstance: "They can see self-host has no Kokumi charge, the license is MIT, and Cloudflare bills their own plan.",
  },
  cue: "proof",
  metric: {
    event: "deploy_click",
    provesWrong: "The free offer is seen and deploy_click does not follow. Naming self-host as free did not send them to deploy.",
  },
};

export function cueId(slot: CueSlot): string {
  return `pricing-${slot}`;
}

/** data-track is the component name the page script stores. data-cue is the stable cue id. */
export function cueAttrsFor(active: CueSlot, slot: CueSlot): Record<string, string> {
  if (active !== slot) return {};
  const id = cueId(slot);
  return { "data-cue": id, "data-track": id };
}

export function cueAttrs(slot: CueSlot): Record<string, string> {
  return cueAttrsFor(pricingHypothesis.cue, slot);
}
