import { cited } from "../domain/compare";
import { vsRow, type CriterionId } from "./vs-shared";

const features = { href: "https://umami.is/features", label: "Umami features" };
const privacy = { href: "https://umami.is/privacy", label: "Umami privacy" };
const issue = { href: "https://github.com/umami-software/umami/issues/4815", label: "Umami issue 4815" };
const env = { href: "https://docs.umami.is/docs/environment-variables", label: "Umami environment variables" };

const them: Record<CriterionId, ReturnType<typeof cited>> = {
  ai: cited(
    "Bots are excluded by default. Issue 4815 says the check is isbot on the user agent, the hit is not stored, and the JavaScript tracker never sees a crawler that does not run the script. The issue was open on the checked date.",
    [issue, env],
  ),
  markdown: cited("The features page does not mention markdown twins or llms.txt.", [features]),
  screen: cited(
    "Realtime data, a compare against a previous range, custom boards, share links, and scheduled email reports.",
    [features],
  ),
  goals: cited("Goals, funnels, revenue, attribution, and custom events.", [features]),
  privacy: cited(
    "The features page says Umami uses no cookies and does not automatically collect personal data, and that no cookie banner is required. The privacy policy says the visitor IP is not a field in analytics records. It is used to build a session id and may appear in operational logs.",
    [features, privacy],
  ),
  selfhost: cited("MIT open-source; self-host on your own server and Postgres database.", [features]),
  hosted: cited("Umami Cloud managed hosting.", [features]),
  sites: cited("Teams, with access to specific websites and role-based permissions.", [features]),
  history: cited("Import from Google Analytics, Plausible, Matomo, and other sources.", [features]),
  links: cited("UTM parameters are collected. Trackable short links and pixels are included.", [features]),
  scorecard: cited(
    "Page views, visitors, and a compare to a previous range. The features page does not list day 1, 7, and 30 against your own median.",
    [features],
  ),
};

export const umamiDoc = {
  path: "/vs/umami",
  name: "Umami",
  description: "Edge AI crawlers, Markdown twins, and $0 Cloudflare self-hosting vs Umami's classic visitor dashboard.",
  summary:
    "Umami drops bots by default using user-agent checks and only sees requests that run JavaScript. Kokumi counts people and edge requests on your own Cloudflare Worker and D1 at $0 SaaS cost, verifying AI crawlers against published IP lists and shipping a self-hosted dashboard and CLI.",
  stay: "You need multi-site team workspaces, conversion funnels, revenue tracking, public share links, or scheduled email reports today without building custom Worker routes.",
  switchTo:
    "You want what Umami issue 4815 asks for: IP-verified AI crawlers alongside Markdown twin and llms.txt counts, a $0 Cloudflare Worker + D1 self-hosted dashboard, and a JSON CLI built for coding agents (`kokumi import umami` brings your daily history over).",
  rows: [
    vsRow("ai", "ai-traffic", them.ai, "kokumi"),
    vsRow("markdown", "edge-analytics", them.markdown, "kokumi"),
    vsRow("screen", "dashboard", them.screen, "split"),
    vsRow("goals", "goals", them.goals, "split"),
    vsRow("privacy", "privacy", them.privacy, "split"),
    vsRow("selfhost", "self-hosting", them.selfhost, "split"),
    vsRow("hosted", "hosted", them.hosted, "them"),
    vsRow("sites", "multi-site", them.sites, "them"),
    vsRow("history", "import", them.history, "split"),
    vsRow("links", "campaign-links", them.links, "split"),
    vsRow("scorecard", "post-scorecard", them.scorecard, "split"),
  ],
  faqs: [
    {
      q: "Can I see AI crawlers in Umami today?",
      a: "Not as a kept report. Issue 4815 is open. The default is to drop the hit.",
    },
    {
      q: "Will Kokumi import my Umami history?",
      a: "Yes. Run kokumi import umami --file <export.csv|json> (with --dry-run first) to load daily history into visits.",
    },
  ],
  switchPath: "/switch/umami",
};
