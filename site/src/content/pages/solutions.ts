import type { PageCopy } from "../../domain/page-copy";
import { cliCommandCount } from "../codex-cli-commands";

export const solutionsPage: PageCopy = {
  path: "/solutions",
  lead: "Pick Kokumi by the question you need answered, or by how you run your sites. Every page below states what works on your Cloudflare account today and where Kokumi is not a fit yet.",
  sections: [
    {
      heading: "Ready to deploy today",
      body: "Kokumi runs as an MIT-licensed Rust Worker and D1 database per site. If you run your own site on Cloudflare, you can count people and verified AI agents at the edge today with $0 SaaS cost.",
      bullets: [
        "Writers and indie builders (/solutions/writers): see which pages moved and track goals without a cookie banner.",
        "Publishers (/solutions/publishers): count verified AI crawlers on HTML, .md, and llms.txt at the edge.",
        `Developers (/solutions/developers): query /api/v1, run ${cliCommandCount} CLI commands, and hand your assistant a read-only token.`,
      ],
      code: {
        lang: "sh",
        snippet: "kokumi describe --format skill",
      },
    },
    {
      heading: "Where fit depends on how you deploy",
      body: "Hosted Kokumi does not exist yet, and multi-site management is planned. Check these two paths first if you want a cloud login or manage dozens of client domains.",
      bullets: [
        "Small businesses (/solutions/small-business): works today if you or your web builder deploys to your Cloudflare account; join /waitlist if you want managed hosting.",
        "Agencies and web builders (/solutions/agencies): works today for single-client builds where the client owns Cloudflare; not ready for multi-site fleets or public share links.",
      ],
    },
    {
      heading: "Start from the job instead",
      body: "If you already know the exact problem you need to solve, jump straight to the feature or comparison guide.",
      bullets: [
        "Find out if AI agents read your site: /features/ai-traffic",
        "Track forms, offer pages, and tool use with source: /features/goals",
        "Import Umami or Plausible history: /features/import",
        "Leave Google Analytics: /vs/google-analytics",
      ],
    },
  ],
};
