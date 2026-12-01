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
  hosted: cited(
    "Hosted in the EU, or Community Edition on a server you run. Community Edition is AGPL and is published twice a year, behind the cloud release.",
    [home, ce],
  ),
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
  description: "How Kokumi compares with Plausible: crawler requests versus clicks from AI assistants.",
  summary:
    "Plausible is a hosted, privacy-friendly dashboard, with a Community Edition you can run yourself. It keeps human visits, filters crawlers out, and groups clicks from AI assistants. It does not keep the crawler requests. Kokumi counts those requests at the edge and checks the IP against the operator's published list. Kokumi has no hosted service, and its dashboard is not deployed.",
  stay: "Stay with Plausible if you want someone else to run it, a one-page dashboard, and goals you can use now. Stay on Community Edition if you want to self-host under the AGPL on your own server. Kokumi fits when you want the crawler counts on your Cloudflare account and you can wait on the screen.",
  rows: [
    vsRow("ai", "ai-traffic", them.ai, "split"),
    vsRow("markdown", "edge-analytics", them.markdown, "kokumi"),
    vsRow("screen", "dashboard", them.screen, "them"),
    vsRow("goals", "goals", them.goals, "them"),
    vsRow("privacy", "privacy", them.privacy, "them"),
    vsRow("hosted", "hosted", them.hosted, "them"),
    vsRow("sites", "multi-site", them.sites, "them"),
    vsRow("history", "import", them.history, "them"),
    vsRow("links", "campaign-links", them.links, "them"),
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
