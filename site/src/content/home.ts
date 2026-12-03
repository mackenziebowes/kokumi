import type { GoalEvent } from "../ports/events";
export { wayfinding, type WayfindingDoor, type WayfindingLane } from "./home-wayfinding";

export const heroVariants = {
  "ai-traffic": {
    title: "Free & Open Source Agent Native Cookieless Analytics",
    frame:
      "Get enterprise-grade traffic visibility that preserves privacy, shared with your agent, for free.",
    features: ["ai-traffic", "edge-analytics"],
  },
};

export const proofVariants = {
  "fixture-demo": {
    title: "Your Cloudflare Edge",
    body: "Run an MIT-licensed Rust Worker and D1 database on your own free Cloudflare account, so both you and your AI agent read the same live numbers with zero vendor fees.",
    points: [
      "Free Cloudflare tier: Workers and D1 run inside your own account with zero SaaS rent.",
      "Shared reality: one live dataset powers the browser dashboard and the JSON agent CLI.",
      "Edge capture: counts humans, IP-verified AI agents, .md twins, and llms.txt without page scripts.",
    ],
    feature: "dashboard",
  },
};

export const ctaVariants = { "config-default": {} };

export const shown = {
  hero: "ai-traffic",
  proof: "fixture-demo",
  cta: "config-default",
} as const;

export const cueBlocks = ["hero", "proof", "cta"] as const;
export type CueBlock = (typeof cueBlocks)[number];

export type Cue =
  | { block: "hero"; variant: keyof typeof heroVariants; id: string }
  | { block: "proof"; variant: keyof typeof proofVariants; id: string }
  | { block: "cta"; variant: keyof typeof ctaVariants; id: string };

export const hypothesis: {
  who: { visitor: string; feeling: string; blames: string; assumed: true };
  goal: { feeling: string; circumstance: string };
  cue: Cue;
  metric: { event: GoalEvent; provesWrong: string };
} = {
  who: {
    visitor: "Publisher who wonders what AI is doing with their work",
    feeling: "Blind and a little uneasy.",
    blames: "The page script never runs for the crawler, so referral traffic stays empty.",
    assumed: true,
  },
  goal: {
    feeling: "Informed and able to act.",
    circumstance: "A verified account of which agents read the site, and whether that read sent a person, is what they think will make them sure.",
  },
  cue: { block: "hero", variant: "ai-traffic", id: "home-hero" },
  metric: {
    event: "deploy_click",
    provesWrong: "The hero is seen and deploy_click follows with no click on the cue. They installed without asking to see the agents.",
  },
};

export const home = {
  description:
    "Free and open source agent-native cookieless analytics. Run a Rust Worker and D1 on your own Cloudflare account for privacy-preserving traffic visibility shared with your agent.",
  steps: [
    { title: "Edge", body: "The page, the markdown twin, and llms.txt are counted when the request hits Cloudflare." },
    { title: "Worker", body: "A Rust Worker classifies humans, verified agents, and unverified crawlers." },
    { title: "D1", body: "Each row is stored in D1 inside your own Cloudflare account." },
    { title: "Your account", body: "The Worker, the database, and the read token stay yours with zero rent." },
  ],
  privacyTitle: "Cookieless Privacy",
  privacyBody:
    "Drop cookie banners and recover opt-out traffic by stripping raw IPs at the edge and hashing visits with a daily UTC salt.",
  privacy: [
    "Edge counts store no IP, user agent, cookie, or id.",
    "Reader views use a daily UTC salt and drop raw IPs by default.",
    "City totals detach into unlinked daily geo_hits rows.",
  ],
  privacyFeature: "privacy",
  horizonTitle: "Post Scorecards & Attribution",
  horizonBody:
    "Compare every post at day 1, 7, and 30 against your own median, keep campaign links intact through social scrubbers, and separate AI reads from cited clicks.",
  sovereignTitle: "Sovereign Infrastructure",
  ossTitle: "Open source",
  oss: "MIT-licensed Rust Worker and D1 schema running in your own Cloudflare account, with built-in free-tier load shedding so traffic spikes never trigger a surprise bill.",
  ossPath: "/open-source",
};
