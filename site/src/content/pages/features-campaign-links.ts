import type { PageCopy } from "../../domain/page-copy";
import {
  campaignLinksApiSnippet,
  campaignLinksCliSnippet,
  campaignLinksLead,
  campaignLinksPath,
} from "../campaign-links";

export const featuresCampaignLinksPage: PageCopy = {
  path: campaignLinksPath,
  lead: campaignLinksLead,
  sections: [
    {
      heading: "Mint first-party /go/ links and isolate preview bots",
      body: "Dark-social apps strip referrers and pre-fetch every pasted link. First-party /go/<channel>/<slug> redirects run on your own Worker and D1 database at zero monthly shortener rent, keeping previewers like Twitterbot and Slackbot in preview_bots while counting real browsers in edge_clicks.",
      bullets: [
        "Validates target destinations at write time and redirect time against relative paths or ALLOWED_ORIGINS.",
        "Sets Cache-Control: no-store, private and X-Robots-Tag: noindex on every 302 redirect.",
        "Manages active and archived links with idempotent POST /api/v1/campaigns writes and kokumi link commands.",
      ],
      code: {
        lang: "sh",
        snippet: campaignLinksCliSnippet,
      },
    },
    {
      heading: "Scrub ?_k= without cookies and keep query parameters",
      body: "Instead of leaving ?utm_source=... query soup in the address bar where shares leak tags across channels, /go/<channel>/<slug> passes ?_k=<channel>/<slug>. The beacon reads _k once on POST /api/hit, hydrates canonical UTMs in D1, and removes _k via history.replaceState.",
      bullets: [
        "Zero cookies set while keeping RAW_IP_OPT_IN=false untouched.",
        "Preserves existing query parameters and #hash fragments when scrubbing _k from the URL bar.",
        "Captures up to 5 UTM parameters on links (4 in hit rollups) plus organic ?utm_* landings.",
      ],
      code: {
        lang: "sh",
        snippet: campaignLinksApiSnippet,
      },
    },
    {
      heading: "Spot mobile webview drop-offs in one ledger",
      body: "Comparing pre-JS edge_clicks against JS-verified beacon_visits surfaces slow pages and in-app browser drop-offs. Any link with at least 5 edge clicks and a landing rate below 65% is flagged in the ledger and CLI exports.",
      bullets: [
        "Inspect registered links, organic UTM rows, and landing rates in GET /api/v1/campaigns.",
        "Quarantine visitor-written UTM strings inside {\"untrusted\": ...} wrappers in CLI JSON.",
      ],
    },
  ],
};
