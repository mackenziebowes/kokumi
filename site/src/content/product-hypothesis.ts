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

export const productHypothesis: PageHypothesis = {
  who: {
    visitor: "An evaluator who might deploy Kokumi",
    feeling: "Lost, and a bit resentful toward analytics.",
    blames: "GA4 feels built for analysts, and a product page that speaks as if planned work already shipped would leave them unable to tell what they would actually get.",
    assumed: true,
  },
  goal: {
    feeling: "Calm and sure: glance, know, and get back to building.",
    circumstance: "Each feature keeps its real status, so they can see what is usable today and deploy on their own Cloudflare account.",
  },
  cue: "proof",
  metric: {
    event: "demo_open",
    provesWrong: "The proof is seen and demo_open does not follow. The status list did not let them glance and know, so they still needed the demo before they would trust it.",
  },
};

export function cueId(slot: CueSlot): string {
  return `product-${slot}`;
}

/** data-track is the component name the page script stores. data-cue is the stable cue id. */
export function cueAttrsFor(active: CueSlot, slot: CueSlot): Record<string, string> {
  if (active !== slot) return {};
  const id = cueId(slot);
  return { "data-cue": id, "data-track": id };
}

export function cueAttrs(slot: CueSlot): Record<string, string> {
  return cueAttrsFor(productHypothesis.cue, slot);
}
