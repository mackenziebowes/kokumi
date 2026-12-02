import type { DocSpec } from "../domain/doc-page";

export const dashboardFeaturePath = "/features/dashboard";

export const dashboardFeatureSpec: DocSpec = {
  path: dashboardFeaturePath,
  description: "Local-first MIT React dashboard reading Worker data through a small server so bearer tokens stay out of the browser.",
  lead: [
    "The MIT dashboard in ",
    { text: "dashboard/", code: true },
    " runs locally against your ",
    { text: "chmod 600", code: true },
    " read token through a tiny local proxy, keeping the collector Worker pure and keeping tokens out of browser JavaScript.",
  ],
  keyFacts: [
    { label: "License", value: "MIT" },
    { label: "Browser tokens", value: "0 (server proxy)" },
    { label: "Panels", value: "4 core views" },
    { label: "Offline mode", value: "dashboard/fixtures/" },
  ],
  sections: [
    {
      id: "architecture",
      heading: "Local-first architecture",
      paragraphs: [
        [
          "Browser bundles never see your Worker bearer token. ",
          { text: "dashboard/server/", code: true },
          " fetches ",
          { text: "/api/v1/counts", code: true },
          " and ",
          { text: "/api/v1/posts", code: true },
          " on localhost (or loads ",
          { text: "dashboard/fixtures/", code: true },
          " offline) and renders React shadcn tables and area charts.",
        ],
      ],
      table: {
        headers: ["Panel", "Data backing", "Note"],
        rows: [
          ["People vs edge hits", "beacon_by_day vs edge[]", "Zero-fills dormant days and excludes partial today in baselines"],
          ["Top pages & sources", "beacon[] normalized host", "Separates Direct traffic from search and AI answer referrers"],
          ["Verified vs claimed agents", "edge[] from classify.rs", "Breaks out HTML pages, .md twins, and llms.txt reads"],
          ["Post scorecard", "/api/v1/posts + counts", "Scores Day 1, Day 7, and Day 30 against site daily median"],
        ],
      },
    },
    {
      id: "try-demo",
      heading: "Try the zero-token browser demo",
      paragraphs: [
        [
          "Open the ",
          { text: "live fixture demo", href: "/demo" },
          " to explore 14 days of real anonymized ",
          { text: "mackenziebowes.com", code: true },
          " counts directly in this site with zero API tokens.",
        ],
      ],
    },
  ],
  faqs: [
    {
      q: "Does the dashboard expose my Kokumi read token to the browser?",
      a: "No. The dashboard server reads your chmod 600 token server-side and proxies /api/v1/counts and /api/v1/posts, so browser JavaScript never sees credentials.",
    },
    {
      q: "Can I inspect the dashboard before deploying a Worker?",
      a: "Yes. You can open the live fixture demo at /demo in your browser or run the dashboard locally against dashboard/fixtures/ with zero API tokens.",
    },
    {
      q: "Is there a hosted Kokumi dashboard?",
      a: "No. Hosted Kokumi is Planned and does not exist today. The live dashboard runs in dashboard/ against your own Worker or local fixtures.",
    },
  ],
  related: [
    { href: "/demo", label: "Interactive fixture demo" },
    { href: "/docs/cli", label: "Agent CLI and skills" },
    { href: "/docs/self-hosting", label: "Self-hosting guide" },
  ],
};
