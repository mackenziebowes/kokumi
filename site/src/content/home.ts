import type { GoalEvent } from "../ports/events";
export { wayfinding, type WayfindingDoor, type WayfindingLane } from "./home-wayfinding";

export const heroVariants = {
  "ai-traffic": {
    title: "Know who actually read your site, human or AI.",
    frame:
      "Dark traffic splits cleanly into real human readers and verified AI crawlers. No cookie banners, and one live board shared with your coding agent.",
    features: ["ai-traffic", "edge-analytics"],
  },
};

export const proofVariants = {
  "fixture-demo": {
    title: "See if Kokumi fits your site and agent.",
    body: "Pick your goal and where your site lives to get the exact install snippet, cookie-banner fix, or 4-line engineering brief alongside the live dataset.",
    points: [
      "Any host via one lightweight tag: drop garish cookie banners on static, Vercel, or Netlify sites with a single cookieless script.",
      "Cloudflare engine plus MIT core: Workers and D1 run in your account at $0 SaaS rent, with hexagonal crates/kokumi-core ready to adapt.",
      "Shared live reality: one dataset powers the browser board, JSON agent CLI, and IP-verified AI traffic counts.",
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
    "Open source, agent-native cookieless analytics. Run a fast Rust Worker and D1 in your own Cloudflare account, with zero cookie banners and no surprise billing on viral spikes.",
  steps: [
    { title: "Edge", body: "Every page, AI read, and /go/ link is counted at the Cloudflare edge." },
    { title: "Worker", body: "A fast Rust Worker separates human readers, verified AI agents, and unverified crawlers." },
    { title: "D1", body: "Structured rows land in D1 inside your own Cloudflare account." },
    { title: "Your agent", body: "Your coding agent queries the same live board via read-only CLI and JSON API." },
  ],
  privacyTitle: "Cookieless Privacy",
  privacyBody:
    "Drop cookie banners without losing clarity. Raw IPs are stripped at the edge, visits hash with a daily UTC salt, and same-visit /go/ links and goals still work cleanly.",
  privacy: [
    "Edge counts store no IP, user agent, cookie, or visitor id.",
    "Reader views hash with a daily UTC salt and drop raw IPs by default.",
    "City totals detach from visits, while same-visit /go/ links and goals work without cross-day tracking.",
  ],
  privacyFeature: "privacy",
  horizonTitle: "Post Scorecards & Attribution",
  horizonBody:
    "Compare every post at day 1, 7, and 30 against your own median, keep cookieless /go/ campaign links intact through social scrubbers, and separate AI reads from cited clicks.",
  sovereignTitle: "Hand analytics to your agent.",
  ossTitle: "Open source",
  oss: "The LLM that already writes and ships your site should handle analytics complexity too. Fast MIT Rust Worker and D1 in your own Cloudflare account, with no surprise billing on viral spikes.",
  ossPath: "/open-source",
};
