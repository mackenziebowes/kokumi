import type { PageCopy } from "../../domain/page-copy";

export const openSourcePage: PageCopy = {
  path: "/open-source",
  lead: "Kokumi is MIT-licensed Rust running on Cloudflare Workers and D1. Inspect every classifier rule, privacy default, and SQL migration in the repository, and run it on your own account at $0 SaaS cost.",
  sections: [
    {
      heading: "What is in the repository",
      body: "One repo holds the collection Worker, D1 schema, JSON CLI, self-hosted dashboard, and marketing site. There is no proprietary core or paywalled privacy flag.",
      bullets: [
        "src/classify.rs and ranges/: edge request classification and operator-published AI IP lists (ranges/SOURCES.md).",
        "src/privacy.rs: zero-cookie enforcement, RAW_IP_OPT_IN=false default, daily UTC SHA-256 hashing, and detached geo_hits.",
        "schema.sql and migrations/: idempotent D1 tables and upgrades (IF NOT EXISTS).",
        "cli/: 15 live commands returning JSON envelopes, plus read and onboarding skills for AI agents.",
      ],
    },
    {
      heading: "Verify the classifier locally",
      body: "You do not need to trust a marketing diagram to see how Kokumi separates people, verified agents, claimed agents, and unconfirmed browsers. Run the verification example directly from source.",
      code: {
        lang: "sh",
        snippet: "git clone https://github.com/mackenziebowes/kokumi\ncd kokumi\ncargo run --example verify",
      },
    },
    {
      heading: "License and honest roadmap status",
      body: "Kokumi is published under the MIT License by Mackenzie Bowes Services Inc. (MBSI). Self-hosting via wrangler and D1 is live today; one-click Cloudflare deploy, multi-site dashboards, public share links, and automated digests are planned; managed hosting is undecided and does not exist yet.",
    },
  ],
};
