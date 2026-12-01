import type { DocSpec } from "../domain/doc-page";

export const docsSelfHostingPath = "/docs/self-hosting";

export const docsSelfHostingSpec: DocSpec = {
  path: docsSelfHostingPath,
  description: "Deploy Kokumi on your own Cloudflare Worker and D1 database on the free plan with progressive enhancement.",
  lead: [
    "Kokumi is MIT open source and runs on Cloudflare Workers plus D1. It never auto-upgrades your Cloudflare plan and surfaces free-tier limits loudly via ",
    { text: "kokumi health", code: true },
    ".",
  ],
  sections: [
    {
      id: "secrets-and-d1",
      heading: "1. Create D1 and set Worker secrets",
      paragraphs: [
        [
          "Create a D1 database, apply ",
          { text: "schema.sql", code: true },
          ", and generate two random secrets: ",
          { text: "READ_TOKEN", code: true },
          " (protects ",
          { text: "/api/v1/*", code: true },
          ") and ",
          { text: "VISITOR_SALT", code: true },
          " (rotates daily SHA-256 visitor keys).",
        ],
      ],
      code: {
        lang: "sh",
        scope: { kind: "mutate", reversible: true },
        expectedSignal: { code: "exit 0", proof: "Worker URL printed and D1 schema applied" },
        content: [
          "wrangler d1 create kokumi",
          "wrangler d1 execute kokumi --remote --file schema.sql",
          "openssl rand -hex 32 | wrangler secret put READ_TOKEN",
          "openssl rand -hex 32 | wrangler secret put VISITOR_SALT",
          "wrangler deploy",
        ].join("\n"),
      },
    },
    {
      id: "progressive-enhancement",
      heading: "2. Cloudflare vs external CMS (progressive enhancement)",
      paragraphs: [
        [
          "Putting Kokumi on a Cloudflare route in front of your origin unlocks edge superpowers: verified AI crawler detection, ",
          { text: ".md", code: true },
          " twin counts, ",
          { text: "llms.txt", code: true },
          " tracking, and same-origin ",
          { text: "<script src=\"/visit.js\" defer></script>", code: true },
          ".",
        ],
        [
          "On non-Cloudflare hosts (Shopify, Squarespace, Wix, WordPress), serve ",
          { text: "/visit.js", code: true },
          " from your Worker with ",
          { text: "data-endpoint", code: true },
          ". CORS headers default to ",
          { text: "*", code: true },
          " or your configured ",
          { text: "ALLOWED_ORIGINS", code: true },
          " allowlist.",
        ],
      ],
      code: {
        lang: "html",
        scope: { kind: "embed" },
        placeholders: ["analytics.example.com"],
        expectedSignal: { code: "HTTP 204", proof: "Beacon hits /api/hit and /api/engaged" },
        content: "<script src=\"https://analytics.example.com/visit.js\" data-endpoint=\"https://analytics.example.com\" defer></script>",
      },
    },
    {
      id: "cli-and-cost-guards",
      heading: "3. Initialize the CLI and monitor free limits",
      paragraphs: [
        [
          "Use ",
          { text: "kokumi init", code: true },
          ", ",
          { text: "kokumi snippet", code: true },
          ", and ",
          { text: "kokumi verify", code: true },
          " to confirm live beacons. If daily D1 writes or Workers requests pass 75% or 95% of Cloudflare's free plan (100k writes/day, 100k requests/day, 500 MB DB), ",
          { text: "kokumi health", code: true },
          " exits with code ",
          { text: "5", code: true },
          ".",
        ],
      ],
    },
    {
      id: "migrations",
      heading: "Upgrading an existing database",
      paragraphs: [
        [
          "All migrations in ",
          { text: "migrations/", code: true },
          " are idempotent. If you are bringing Umami or Plausible history with export drift, see ",
          { text: "SCHEMA-UPDATE.md", code: true },
          " in the repository.",
        ],
      ],
    },
  ],
  related: [
    { href: "/docs/quickstart", label: "Quickstart" },
    { href: "/docs/cli", label: "CLI reference" },
    { href: "/docs/api", label: "Worker API reference" },
  ],
};
