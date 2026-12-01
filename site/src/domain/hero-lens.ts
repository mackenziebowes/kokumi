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
  }
}

export interface TrackDef {
  band: "verified" | "claimed" | "human";
  rgb: string;
  label: string;
  ratio: number;
}

export const HERO_TRACKS: readonly TrackDef[] = [
  { band: "verified", rgb: "90, 184, 150", label: "OAI-SearchBot · verified · /post.md", ratio: 0.22 },
  { band: "verified", rgb: "90, 184, 150", label: "PerplexityBot · verified · /llms.txt", ratio: 0.31 },
  { band: "verified", rgb: "90, 184, 150", label: "GPTBot · verified · /rss.xml", ratio: 0.40 },
  { band: "claimed", rgb: "200, 154, 75", label: "Spoofed GPTBot · unverified", ratio: 0.51 },
  { band: "claimed", rgb: "200, 154, 75", label: "ClaudeBot · claimed UA", ratio: 0.60 },
  { band: "human", rgb: "137, 168, 200", label: "Human · zero cookies", ratio: 0.71 },
  { band: "verified", rgb: "90, 184, 150", label: "ChatGPT-User · live fetch", ratio: 0.80 },
];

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
