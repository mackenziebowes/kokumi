import type { PageCopy } from "../../domain/page-copy";

export const aboutPage: PageCopy = {
  path: "/about",
  lead: "Kokumi is agent-friendly web analytics built by Mackenzie Bowes Services Inc. (MBSI). It counts humans and AI agents at Cloudflare's edge so you can see who reads your pages, .md twins, and llms.txt without installing a third-party tracker.",
  sections: [
    {
      heading: "Why we built it",
      body: "Standard browser scripts only see visitors that execute JavaScript. That leaves AI crawlers, Markdown fetches, and llms.txt requests invisible, while tempting sites into heavy client-side trackers. Kokumi splits measurement into two layers: edge classification in Rust on Cloudflare Workers for every HTTP request, plus a lightweight page beacon for real reader engagement.",
    },
    {
      heading: "Built for humans and their coding agents",
      body: "Every capability in the dashboard has CLI parity. Your assistant can onboard a Worker, verify live beacons, inspect privacy defaults, check free-tier limits, and query counts through structured JSON commands without scraping a web UI.",
      code: {
        lang: "sh",
        snippet: "kokumi describe --format onboarding-skill\nkokumi health",
      },
    },
    {
      heading: "Company and operating boundary",
      body: "Kokumi is developed and maintained by Mackenzie Bowes Services Inc. (MBSI). When you self-host Kokumi, your analytics traffic and D1 database stay inside your own Cloudflare account. MBSI never sees your visitor rows, never holds your READ_TOKEN, and never auto-upgrades your Cloudflare plan.",
    },
  ],
};
