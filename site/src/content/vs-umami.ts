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
  hosted: cited("Umami Cloud, or self-host the open-source platform on your own servers.", [features]),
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
  description: "How Kokumi compares with Umami: crawlers and IP checks, and the dashboard Umami already has.",
  summary:
    "Umami is the closer product if you want a dashboard you can open today. It has realtime numbers, goals, funnels, revenue, UTM links, share links, email reports, teams, and a cloud or self-hosted install. It drops bot hits by default, and that check is the user agent. Kokumi is the edge count asked for in Umami issue 4815, including markdown twins, with agents checked against published IP lists. The screen for those counts is still in progress.",
  stay: "Stay with Umami if you need the dashboard, the goals, and the reports this week. Kokumi does not ship those. Switch only if the missing piece is the crawler record.",
  rows: [
    vsRow("ai", "ai-traffic", them.ai, "kokumi"),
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
