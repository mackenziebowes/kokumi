export type LensMode = "edge" | "script";

export type LensEvent =
  | { type: "select"; mode: LensMode }
  | { type: "toggle" };

export function reduceLens(mode: LensMode, event: LensEvent): LensMode {
  switch (event.type) {
    case "select":
      return event.mode;
    case "toggle":
      return mode === "edge" ? "script" : "edge";
    default:
      throw new Error(`Unhandled lens event: ${JSON.stringify(event)}`);
  }
}

export interface TrackDef {
  band: "verified" | "claimed" | "human";
  rgb: string;
  label: string;
  ratio: number;
}

export const HERO_TRACKS: readonly TrackDef[] = [
  { band: "verified", rgb: "90, 184, 150", label: "OAI-SearchBot · verified AI", ratio: 0.22 },
  { band: "verified", rgb: "90, 184, 150", label: "PerplexityBot · verified AI", ratio: 0.31 },
  { band: "verified", rgb: "90, 184, 150", label: "GPTBot · verified AI", ratio: 0.40 },
  { band: "claimed", rgb: "200, 154, 75", label: "Spoofed bot · quarantined", ratio: 0.51 },
  { band: "claimed", rgb: "200, 154, 75", label: "Claimed bot · quarantined", ratio: 0.60 },
  { band: "human", rgb: "137, 168, 200", label: "Human reader · zero cookies", ratio: 0.71 },
  { band: "verified", rgb: "90, 184, 150", label: "ChatGPT-User · cited click", ratio: 0.80 },
];

export type ChoreographyMode = "split" | "launch" | "agent" | "privacy" | "team";

export interface ChoreographyWeights {
  readonly verifiedAlpha: number;
  readonly claimedAlpha: number;
  readonly humanAlpha: number;
  readonly meridianAlpha: number;
  readonly dissolveClaimed: boolean;
}

const CHOREOGRAPHY_WEIGHTS: Record<ChoreographyMode, ChoreographyWeights> = {
  split: { verifiedAlpha: 0.95, claimedAlpha: 0.38, humanAlpha: 1.0, meridianAlpha: 0.9, dissolveClaimed: false },
  launch: { verifiedAlpha: 0.88, claimedAlpha: 0.14, humanAlpha: 1.0, meridianAlpha: 0.85, dissolveClaimed: true },
  agent: { verifiedAlpha: 1.0, claimedAlpha: 0.25, humanAlpha: 0.9, meridianAlpha: 1.0, dissolveClaimed: false },
  privacy: { verifiedAlpha: 0.55, claimedAlpha: 0.08, humanAlpha: 1.0, meridianAlpha: 1.0, dissolveClaimed: true },
  team: { verifiedAlpha: 0.95, claimedAlpha: 0.12, humanAlpha: 1.0, meridianAlpha: 0.85, dissolveClaimed: true },
};

export function choreographyWeights(mode: ChoreographyMode): ChoreographyWeights {
  return CHOREOGRAPHY_WEIGHTS[mode];
}

export const PINNED_CALLOUT_TRACKS = [0, 2, 4, 5] as const;

export interface LensReadout {
  status: string;
  meridianLabel: string;
  verifiedAi: string;
  mdTwins: string;
  humans: string;
  blindNote: string | null;
}

export function lensReadout(mode: LensMode): LensReadout {
  if (mode === "edge") {
    return {
      status: "EDGE LENS · ACTIVE",
      meridianLabel: "CF EDGE · MERIDIAN 00",
      verifiedAi: "1,215",
      mdTwins: "4,713",
      humans: "2,062",
      blindNote: null,
    };
  }
  return {
    status: "PAGE SCRIPT · 88% BLIND",
    meridianLabel: "NO EDGE MERIDIAN · JS ONLY",
    verifiedAi: "0",
    mdTwins: "0",
    humans: "2,062",
    blindNote: "humans only",
  };
}
