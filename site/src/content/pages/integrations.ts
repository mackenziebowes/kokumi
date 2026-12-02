import type { PageCopy } from "../../domain/page-copy";

export const integrationsPage: PageCopy = {
  path: "/integrations",
  lead: "Connect Kokumi to static sites, full-stack frameworks, external hosts, AI coding agents, and historical exports from Umami or Plausible.",
  sections: [
    {
      heading: "Frameworks and hosting stacks (live)",
      body: "Kokumi works anywhere you can place a Cloudflare route or drop a single script tag.",
      bullets: [
        "Astro, Next.js, Hugo, plain HTML, Cloudflare Pages: route traffic through the Kokumi Worker for full edge classification (people, verified AI, .md twins, llms.txt) plus same-origin /visit.js.",
        "External CMS hosts (Shopify, Squarespace, Wix, WordPress): embed /visit.js with data-endpoint pointing at your Worker and configure ALLOWED_ORIGINS.",
      ],
    },
    {
      heading: "CLI, agent skills, Read API, and data importers (live)",
      body: "Automate reporting and migrations without touching a browser. The CLI ships 15 live JSON commands plus onboarding and read skills for AI assistants, while the Read API serves counts, hits, views, internal links, goals, health, and privacy state behind READ_TOKEN.",
      bullets: [
        "CLI & Agent Skills: kokumi describe --format onboarding-skill, kokumi health, kokumi goal add, kokumi verify.",
        "Umami & Plausible Importer: bring existing CSV or JSON history via kokumi import or POST /api/v1/import.",
        "Read API: JSON endpoints under /api/v1/counts, /api/v1/views, /api/v1/internal, /api/v1/links, /api/v1/tools, and /api/v1/goals.",
      ],
      code: {
        lang: "sh",
        snippet: "kokumi import plausible --file export.csv",
      },
    },
    {
      heading: "Notifications and digests (planned)",
      body: 'Slack and Email anomaly digests ("what moved" alerts sent only when traffic shifts against your baseline) are planned and not yet built into Kokumi. Today, wire your own cron against kokumi health and kokumi moved --since yesterday.',
    },
  ],
};
