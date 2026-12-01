import { routeByPath } from "./routes";
import { site } from "./site";

export type FooterLink = {
  href: string;
  label: string;
  when?: "hosted";
};

export type FooterColumn = { heading: string; links: FooterLink[] };

export const footerColumns: FooterColumn[] = [
  {
    heading: "Product",
    links: [
      { href: "/features/ai-traffic", label: "AI traffic" },
      { href: "/features/edge-analytics", label: "People vs agents" },
      { href: "/features/dashboard", label: "Dashboard" },
      { href: "/features/post-scorecard", label: "Post scorecard" },
      { href: "/features/campaign-links", label: "Campaign links" },
      { href: "/features/goals", label: "Goals" },
      { href: "/features/digest", label: "Digest" },
      { href: "/features/share-links", label: "Share links" },
      { href: "/features/cli", label: "CLI and skills" },
      { href: "/product", label: "All features" },
      { href: "/demo", label: "Live demo" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    heading: "Solutions",
    links: [
      { href: "/solutions/writers", label: "Writers and indie builders" },
      { href: "/solutions/publishers", label: "Publishers" },
      { href: "/solutions/small-business", label: "Small businesses" },
      { href: "/solutions/agencies", label: "Agencies" },
      { href: "/solutions/developers", label: "Developers" },
    ],
  },
  {
    heading: "Compare",
    links: [
      { href: "/vs/umami", label: "vs Umami" },
      { href: "/vs/plausible", label: "vs Plausible" },
      { href: "/vs/google-analytics", label: "vs Google Analytics" },
      { href: "/vs/cloudflare-web-analytics", label: "vs Cloudflare Web Analytics" },
      { href: "/vs", label: "All comparisons" },
    ],
  },
  {
    heading: "Learn",
    links: [
      { href: "/blog", label: "Blog" },
      { href: "/ai-traffic", label: "AI traffic hub" },
      { href: "/ai-traffic/agents", label: "AI agent directory" },
      { href: "/glossary", label: "Glossary" },
      { href: "/changelog", label: "Changelog" },
      { href: "/roadmap", label: "Roadmap" },
    ],
  },
  {
    heading: "Developers",
    links: [
      { href: "/docs", label: "Docs" },
      { href: "/docs/quickstart", label: "Quickstart" },
      { href: "/docs/api", label: "API reference" },
      { href: "/integrations", label: "Integrations" },
      { href: "/open-source", label: "Open source" },
      { href: site.githubUrl, label: "GitHub" },
      { href: "/llms.txt", label: "llms.txt" },
    ],
  },
  {
    heading: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
      { href: "/waitlist", label: "Hosted waitlist" },
      { href: "/security", label: "Security" },
      { href: "/status", label: "Status", when: "hosted" },
      { href: "/brand", label: "Brand" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { href: "/legal/privacy", label: "Privacy" },
      { href: "/legal/terms", label: "Terms" },
      { href: "/features/privacy", label: "Data we store" },
      { href: "/legal/dpa", label: "DPA", when: "hosted" },
      { href: "/legal/subprocessors", label: "Subprocessors", when: "hosted" },
    ],
  },
];

export function isFooterLinkVisible(link: FooterLink): boolean {
  if (link.when === "hosted" && site.ctaMode !== "hosted") return false;
  if (link.href.startsWith("http")) return true;
  const route = routeByPath(link.href);
  if (!route) return link.href === "/llms.txt";
  if (link.when === "hosted") return true;
  return route.phase === "launch";
}
