import { cited } from "../domain/compare";
import { vsRow, type CriterionId } from "./vs-shared";

const cookies = { href: "https://support.google.com/analytics/answer/11397207?hl=en", label: "Google Analytics cookies" };
const consent = { href: "https://support.google.com/analytics/answer/10000067?hl=en", label: "Google consent mode" };
const events = { href: "https://support.google.com/analytics/answer/9267568?hl=en", label: "Google Analytics key events" };
const about = { href: "https://marketingplatform.google.com/about/analytics/", label: "Google Analytics" };
const umami = { href: "https://umami.is/features", label: "Umami features" };

const them: Record<CriterionId, ReturnType<typeof cited>> = {
  ai: cited(
    "The documented website tag is JavaScript. Those pages do not describe a stored report of crawlers that never run the tag, or a check against an operator's published IP list.",
    [cookies],
  ),
  markdown: cited("The cookie and tag page does not mention markdown twins or llms.txt.", [cookies]),
  screen: cited("Google describes shareable reports, built-in automation, and cross-platform attribution.", [about]),
  goals: cited(
    "Any event can be marked as a key event. Reports count them. Advertising reports credit touchpoints, and a key event can become a Google Ads conversion.",
    [events],
  ),
  privacy: cited(
    "The JavaScript tags set first-party cookies _ga and _ga_ plus the measurement id, for 2 years by default, to distinguish users and sessions. Consent mode is separate and does not include a banner. With analytics_storage denied, those cookies are not read or written, and cookieless pings can still be sent.",
    [cookies, consent],
  ),
  hosted: cited(
    "The about page presents Google Analytics as Google's product, alongside Google Ads, Search Ads 360, Display & Video 360, Google Cloud, and Search Console.",
    [about],
  ),
  sites: cited("The about page describes measurement across sites and apps.", [about]),
  history: cited(
    "There is nothing to import into. Umami's features page lists an import from Google Analytics. Kokumi's importer does not.",
    [about, umami],
  ),
  links: cited(
    "Key events can be attributed to touchpoints in the Advertising reports. The about page calls this cross-platform attribution.",
    [events, about],
  ),
  scorecard: cited(
    "The about page and the key events page do not list a post's day 1, 7, and 30 against your own median.",
    [about, events],
  ),
};

export const gaDoc = {
  path: "/vs/google-analytics",
  name: "Google Analytics",
  description: "How Kokumi compares with Google Analytics, including the Google tools you would give up.",
  summary:
    "Google Analytics is Google's hosted measurement product. The website tag is JavaScript, and by default it sets first-party cookies to tell users and sessions apart. It connects to the advertising and publisher tools Google lists on the Analytics page. Kokumi does not replace that. It counts people and agents on your Cloudflare account, and it does not send conversions to Google Ads.",
  stay: "Stay if you bid in Google Ads, build audiences from Analytics, or rely on key events and the advertising reports. You would give those up, and you would give up a finished reporting product. Kokumi drops raw IPs by default (RAW_IP_OPT_IN=false) and detaches geo totals, though compliance decisions still stay on your own legal assessment.",
  giveUp: [
    cited(
      "Key events turned into Google Ads conversions, and the Advertising reports that credit touchpoints.",
      [events],
    ),
    cited(
      "The tools Google lists beside Analytics: Google Ads, Search Ads 360, Display & Video 360, Google Cloud, and Search Console.",
      [about],
    ),
  ],
  rows: [
    vsRow("ai", "ai-traffic", them.ai, "kokumi"),
    vsRow("markdown", "edge-analytics", them.markdown, "kokumi"),
    vsRow("screen", "dashboard", them.screen, "them"),
    vsRow("goals", "goals", them.goals, "them"),
    vsRow("privacy", "privacy", them.privacy, "split"),
    vsRow("hosted", "hosted", them.hosted, "them"),
    vsRow("sites", "multi-site", them.sites, "them"),
    vsRow("history", "import", them.history, "them"),
    vsRow("links", "campaign-links", them.links, "them"),
    vsRow("scorecard", "post-scorecard", them.scorecard, "split"),
  ],
  faqs: [
    {
      q: "Does Kokumi replace Google Ads measurement?",
      a: "No. A key event can become a Google Ads conversion. Nothing in the Kokumi registry sends conversions to Google Ads.",
    },
    {
      q: "Will Kokumi import my Google Analytics history?",
      a: "No. The Live importer supports Umami and Plausible exports. Kokumi has no Google Analytics importer.",
    },
  ],
  switchPath: "/switch/google-analytics",
};
