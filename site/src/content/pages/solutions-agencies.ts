import type { PageCopy } from "../../domain/page-copy";

export const solutionsAgenciesPage: PageCopy = {
  path: "/solutions/agencies",
  lead: "Hand clients self-owned analytics on their own Cloudflare account with zero recurring SaaS cost and verifiable privacy guarantees. Kokumi works today for single-client deployments, and is not yet built for multi-site agency fleets.",
  sections: [
    {
      heading: "Where Kokumi is not a fit yet",
      body: "If you need one dashboard across 30 client domains with one-click shareable report links, Kokumi is not ready for that workflow today.",
      bullets: [
        "Multi-site is planned: today every site requires its own Cloudflare Worker, D1 database, and read token.",
        "Public share links are planned: there is no separate read-only share token to drop into a client report yet.",
        "Hosted Kokumi is undecided, and one-click Cloudflare deploy is planned (wrangler and D1 schema steps are required today).",
      ],
    },
    {
      heading: "Where Kokumi works well today",
      body: "For bespoke builds and high-trust retainers where the client owns their Cloudflare account, Kokumi removes third-party data processors and gives both teams a clean, auditable stack.",
      bullets: [
        "Deploy the MIT-licensed Rust Worker and self-hosted dashboard/ Worker straight into the client's Cloudflare account.",
        "Configure conversion goals (kokumi goal add) and import Umami or Plausible history (kokumi import) before launch.",
        "End onboarding cleanly with kokumi handover, which drops the local write_token and proves HTTP 403 write refusal.",
      ],
      code: {
        lang: "sh",
        snippet: "kokumi handover",
      },
    },
    {
      heading: "Verify installs before client handoff",
      body: "Never hand over a broken analytics tag. Use the CLI to print the exact framework snippet, send a synthetic beacon check, and confirm classifier and quota health before launch.",
      bullets: [
        "Generate clean install tags with kokumi snippet --platform astro (also supports html, nextjs, and hugo).",
        "Confirm live view ingestion with kokumi verify --path /.",
        "Check beacon status and Cloudflare free-plan limits with kokumi health.",
      ],
      code: {
        lang: "sh",
        snippet: "kokumi verify --path /",
      },
    },
  ],
};
