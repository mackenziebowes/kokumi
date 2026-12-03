import type { MegaMenuData } from "../domain/nav";

export const primaryMenus: MegaMenuData[] = [
  {
    id: "features",
    label: "Features",
    columns: [
      {
        heading: "See",
        links: [
          { href: "/features/ai-traffic", note: "Which AI agents read you, verified by IP" },
          { href: "/features/edge-analytics", label: "People vs agents", note: "Counted at the edge, not by a script alone" },
          { href: "/features/dashboard", note: "One screen per site" },
          { href: "/features/reading", note: "How far people actually read" },
        ],
      },
      {
        heading: "Know what worked",
        links: [
          { href: "/features/post-scorecard", note: "Day 1, 7, 30 vs your median" },
          { href: "/features/campaign-links", note: "Credit the exact post that sent people" },
          { href: "/features/goals", note: "Forms, offer pages, tools, with source" },
          { href: "/features/digest", label: "What moved digest", note: "A note only when something changed" },
        ],
      },
      {
        heading: "Plug in",
        links: [
          { href: "/features/api", label: "Read API", note: "JSON routes behind a read token" },
          { href: "/features/cli", label: "CLI and skills", note: "JSON CLI and read skill for your assistant" },
          { href: "/features/share-links", label: "Share links", note: "Read-only boards for posts and clients" },
          { href: "/features/multi-site", label: "Many sites", note: "One deploy for every site" },
          { href: "/features/import", label: "Importer", note: "Bring Umami or Plausible history" },
        ],
      },
    ],
    featured: { title: "Live demo", href: "/demo", note: "Fixture dashboard. No read token in the browser." },
    bottom: [
      { href: "/features/privacy", label: "Privacy" },
      { href: "/changelog", label: "Changelog" },
      { href: "/roadmap", label: "Roadmap" },
      { href: "/product", label: "Everything in Kokumi" },
    ],
  },
  {
    id: "solutions",
    label: "Solutions",
    columns: [
      {
        heading: "By who you are",
        links: [
          { href: "/solutions/writers", label: "Writers and indie builders", note: "Know which post worked" },
          { href: "/solutions/publishers", label: "Publishers", note: "See what AI does with your work" },
          { href: "/solutions/small-business", label: "Small businesses", note: "Know where leads come from" },
          { href: "/solutions/agencies", label: "Agencies and web builders", note: "Reports clients believe" },
          { href: "/solutions/developers", label: "Developers", note: "Your account, your data, MIT" },
        ],
      },
      {
        heading: "By job",
        links: [
          { href: "/features/ai-traffic", label: "Find out if AI reads you" },
          { href: "/features/post-scorecard", label: "Know which post worked" },
          { href: "/features/goals", label: "Prove the site brings leads" },
          { href: "/vs/google-analytics", label: "Leave Google Analytics" },
        ],
      },
    ],
    featured: { title: "Solutions router", href: "/solutions", note: "Pick a path by audience or by job." },
  },
];
