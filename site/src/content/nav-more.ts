import type { MegaMenuData } from "../domain/nav";
import { site } from "./site";

export const moreMenus: MegaMenuData[] = [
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
          { href: "/pricing", label: "Pricing", note: "MIT self-hosted, zero rent" },
        ],
      },
      {
        heading: "Compare",
        links: [
          { href: "/vs/umami", label: "Kokumi vs Umami", note: "The tool Kokumi extends" },
          { href: "/vs/plausible", label: "Kokumi vs Plausible", note: "Hosted privacy analytics" },
          { href: "/vs/google-analytics", label: "Kokumi vs Google Analytics", note: "What you give up and gain" },
          { href: "/vs/cloudflare-web-analytics", label: "Kokumi vs Cloudflare Web Analytics" },
          { href: "/vs", label: "All comparisons", note: "Side by side" },
          { href: "/switch/umami", label: "Switch from Umami", feature: "import", note: "Phase 3, needs importer" },
          { href: "/switch/plausible", label: "Switch from Plausible", feature: "import", note: "Phase 3, needs importer" },
          { href: "/switch/google-analytics", label: "Switch from Google Analytics" },
        ],
      },
    ],
    featured: { title: "What JS trackers miss", href: "/vs", note: "AI agents, markdown twins, and checks against published IP lists." },
    bottom: [
      { href: "/demo", label: "Live demo", goal: { name: "demo_open", label: "Live demo" } },
      { href: site.githubUrl, label: "GitHub", goal: { name: "github_click" }, ariaLabel: "Kokumi on GitHub" },
      { href: "/changelog", label: "Changelog" },
      { href: "/roadmap", label: "Roadmap" },
      { href: "/open-source", label: "Open source" },
      { href: "/about", label: "About" },
    ],
  },
];
