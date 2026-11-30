import type { GoalEvent } from "../ports/events";

export const heroVariants = {
  "ai-traffic": {
    title: "Count the AI agents a page script misses",
    frame:
      "Kokumi counts the request at your Cloudflare edge, including agents that never run your script. An agent is verified when its IP is on the operator's published list.",
    features: ["ai-traffic", "edge-analytics"],
  },
};

export const proofVariants = {
  "fixture-demo": {
    title: "Look at a dashboard screen",
    body: "Fixture data. No read token in the browser.",
    feature: "dashboard",
  },
};

export const ctaVariants = {
  "config-default": {},
};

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
    "Kokumi counts people and AI agents at your Cloudflare edge, and checks agents against published IP lists.",
  jobsTitle: "Three jobs",
  jobs: [
    {
      title: "Know what worked",
      body: "You publish, and the visit arrives with no source you can name. You want each post set against your own usual, and a source that names the thread.",
      features: ["post-scorecard", "campaign-links"],
    },
    {
      title: "See what AI reads",
      body: "You want to know which agents fetched the work, and whether a person arrived from that fetch.",
      features: ["ai-traffic"],
    },
    {
      title: "Prove the site works",
      body: "An inquiry comes in and the record names the form. You want the channel and the landing page attached to it.",
      features: ["goals"],
    },
  ],
  howTitle: "How a request is counted",
  steps: [
    { title: "Edge", body: "The page, the markdown twin, and llms.txt are counted when the request hits Cloudflare." },
    { title: "Worker", body: "A Rust Worker classifies who asked." },
    { title: "D1", body: "The row is stored in D1 on that same account." },
    { title: "Your account", body: "The Worker, the database, and the read token stay in your Cloudflare account." },
  ],
  compareTitle: "What a page script misses",
  compareNote: "A page script runs only after JavaScript loads. Kokumi counts the request at the edge.",
  rows: [
    {
      criterion: "AI agents",
      script: "A crawler that does not run JavaScript leaves no hit.",
      edge: "The request is counted, then checked against the operator's published IP list.",
      feature: "ai-traffic",
    },
    {
      criterion: "Markdown twins",
      script: "The script on the HTML page does not run when the .md twin is fetched.",
      edge: "The twin request is counted at the edge, along with llms.txt.",
      feature: "edge-analytics",
    },
    {
      criterion: "Verified by IP",
      script: "A page script can read a user-agent string, and that string can be copied.",
      edge: "Verified means the IP is on the operator's published list.",
      feature: "ai-traffic",
    },
  ],
  privacyTitle: "What is stored",
  privacy: [
    "Edge counts store no IP, no user-agent text, no cookie and no id.",
    "Reader views from the page beacon keep the IP, a salted visitor key, rough location, network and device class, and a reader can be forgotten.",
  ],
  privacyFeature: "privacy",
  ossTitle: "Open source",
  oss: "Kokumi is MIT licensed. The Worker and this site are in the public repository. You run the Worker on your own Cloudflare account.",
  ossPath: "/open-source",
};

export type Band = {
  cue: CueBlock | ""; level: 1 | 2 | 3; title: string; body?: string;
  features?: readonly string[]; facts?: readonly string[];
  steps?: readonly { title: string; body: string }[]; rows?: typeof home.rows;
  note?: string; card?: boolean; cta?: boolean; link?: boolean; oss?: boolean;
};
