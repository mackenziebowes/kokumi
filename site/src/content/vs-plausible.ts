import { cited } from "../domain/compare";
import { vsRow, type CriterionId } from "./vs-shared";

const home = { href: "https://plausible.io/", label: "Plausible" };
const bots = { href: "https://plausible.io/docs/bot-traffic-filtering", label: "Plausible bot filtering" };
const ce = { href: "https://plausible.io/self-hosted-web-analytics", label: "Plausible self-hosted" };

const them: Record<CriterionId, ReturnType<typeof cited>> = {
  ai: cited(
    "GPTBot, ClaudeBot, and PerplexityBot do not run the script, so they are not counted as visitors. Clicks from ChatGPT, Claude, Perplexity, Gemini, and Copilot are sources, grouped as AI Assistants. The docs say to use server or CDN logs for crawler requests.",
    [bots],
  ),
  markdown: cited(
    "The bot docs say crawlers may fetch HTML or markdown, and that those requests are outside Plausible. They do not mention llms.txt.",
    [bots],
  ),
  screen: cited("A one-page dashboard with a real-time view, for the sites on the account.", [home]),
  goals: cited(
    "Goals and custom events. Cloud adds funnels and revenue. Community Edition does not include marketing funnels or ecommerce revenue goals.",
    [home, ce],
  ),
  privacy: cited(
    "The homepage says Plausible does not use cookies or persistent identifiers, and that no cookie banner is needed.",
    [home],
  ),
  selfhost: cited("AGPL Community Edition published twice a year behind Cloud; run on your own server.", [ce]),
  hosted: cited("Managed hosting in the EU.", [home]),
  sites: cited(
    "Cloud is the managed product and the homepage shows plans for more than one site. Community Edition is an install you run.",
    [home, ce],
  ),
  history: cited("The homepage says you can import Google Analytics stats.", [home]),
  links: cited("The homepage describes UTM campaigns with channel grouping.", [home]),
  scorecard: cited(
    "The homepage and the bot docs do not list a post's day 1, 7, and 30 against your own median.",
    [home, bots],
  ),
};

export const plausibleDoc = {
  path: "/vs/plausible",
  name: "Plausible",
  description: "Edge AI crawler verification, Markdown twin counts, and $0 Cloudflare self-hosting vs Plausible.",
  summary:
    "Plausible tracks human script visits and filters crawlers out, grouping AI assistant clicks without keeping crawler reads. Kokumi counts people and edge bots on your own Cloudflare Worker and D1, ships a self-hosted dashboard and JSON CLI, and verifies crawler IPs against operator lists.",
  stay: "You want managed EU SaaS hosting, multi-site team plans, or funnels without deploying anything to Cloudflare yourself, and Plausible Community Edition's semi-annual AGPL releases fit your workflow.",
  switchTo:
    "You want $0 MIT self-hosting on your own Cloudflare Worker + D1, IP-verified AI crawler and Markdown twin counts in one self-hosted dashboard, and a CLI for agents (`kokumi import plausible` brings your daily history over).",
  rows: [
    vsRow("ai", "ai-traffic", them.ai, "split"),
    vsRow("markdown", "edge-analytics", them.markdown, "kokumi"),
    vsRow("screen", "dashboard", them.screen, "split"),
    vsRow("goals", "goals", them.goals, "split"),
    vsRow("privacy", "privacy", them.privacy, "split"),
    vsRow("selfhost", "self-hosting", them.selfhost, "kokumi"),
    vsRow("hosted", "hosted", them.hosted, "them"),
    vsRow("sites", "multi-site", them.sites, "them"),
    vsRow("history", "import", them.history, "split"),
    vsRow("links", "campaign-links", them.links, "kokumi"),
    vsRow("scorecard", "post-scorecard", them.scorecard, "split"),
  ],
  faqs: [
    {
      q: "Does Plausible show AI traffic?",
      a: "It shows people who click through from AI assistants. It does not keep crawler requests. The docs say to use server or CDN logs for those.",
    },
    {
      q: "Will Kokumi import my Plausible history?",
      a: "Yes. Run kokumi import plausible --file <export.csv|json> (with --dry-run first) to load daily history into visits.",
    },
  ],
  switchPath: "/switch/plausible",
};
