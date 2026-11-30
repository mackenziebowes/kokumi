import type { MegaMenuData } from "../domain/nav";

export const moreMenus: MegaMenuData[] = [
  {
    id: "compare",
    label: "Compare",
    columns: [
      {
        heading: "Kokumi vs",
        links: [
          { href: "/vs/umami", label: "Umami", note: "The tool Kokumi extends" },
          { href: "/vs/plausible", label: "Plausible", note: "Hosted privacy analytics" },
          { href: "/vs/google-analytics", label: "Google Analytics", note: "What you give up and gain" },
          { href: "/vs/cloudflare-web-analytics", label: "Cloudflare Web Analytics" },
          { href: "/vs", label: "All comparisons", note: "Side by side" },
        ],
      },
      {
        heading: "Switch",
        links: [
          { href: "/switch/umami", label: "From Umami", feature: "import", note: "Phase 3, needs importer" },
          { href: "/switch/plausible", label: "From Plausible", feature: "import", note: "Phase 3, needs importer" },
          { href: "/switch/google-analytics", label: "From Google Analytics" },
        ],
      },
    ],
    featured: { title: "What JS trackers miss", href: "/vs", note: "AI agents, markdown twins, and checks against published IP lists." },
  },
  {
    id: "resources",
    label: "Resources",
    columns: [
      {
        heading: "Learn",
        links: [
          { href: "/blog", label: "Blog" },
          { href: "/ai-traffic", label: "AI traffic hub", note: "What AI traffic is, by purpose" },
          { href: "/ai-traffic/agents", label: "AI agent directory", note: "Every agent Kokumi knows" },
          { href: "/glossary", label: "Glossary" },
        ],
      },
      {
        heading: "Build",
        links: [
          { href: "/docs", label: "Docs" },
          { href: "/docs/quickstart", label: "Quickstart" },
          { href: "/docs/api", label: "API reference" },
          { href: "/integrations", label: "Integrations" },
        ],
      },
      {
        heading: "Project",
        links: [
          { href: "/changelog", label: "Changelog" },
          { href: "/roadmap", label: "Roadmap" },
          { href: "/open-source", label: "Open source", note: "MIT on GitHub" },
          { href: "/about", label: "About" },
        ],
      },
    ],
    featured: { title: "Latest post", href: "/blog", note: "No posts yet." },
  },
];
