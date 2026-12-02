import type { PageCopy } from "../../domain/page-copy";

export const solutionsPublishersPage: PageCopy = {
  path: "/solutions/publishers",
  lead: "Measure what AI crawlers fetch from your site, verified against operators' published IP lists rather than trusting user-agent strings. Kokumi counts every HTML page, .md twin, and llms.txt request at the Cloudflare edge.",
  sections: [
    {
      heading: "Separate verified AI crawlers from spoofed strings",
      body: "Page scripts miss non-JavaScript requests completely. Kokumi's Rust Worker classifies every edge request into people, verified agents, claimed agents, unconfirmed browsers, or unrecognised callers before serving the file.",
      bullets: [
        "Verified status requires a match against published operator IP lists in ranges/, never a user-agent substring alone.",
        "Edge rows keep zero IP addresses, zero user-agent text, zero cookies, and zero visitor IDs.",
        "Internal link journeys and on-site tool usage are live via /api/v1/internal, /api/v1/links, and /api/v1/tools.",
      ],
      code: {
        lang: "sh",
        snippet: "kokumi agents --cited --since 7d",
      },
    },
    {
      heading: "Verify collection health and privacy posture live",
      body: "When a beacon breaks or a Cloudflare quota nears its limit, Kokumi flags it through /api/v1/health and the CLI canary check. Editorial and legal teams can inspect live stored-versus-omitted fields at any time.",
      bullets: [
        "Classifier canary and free-plan limit guards run via kokumi health.",
        "Raw IPs are dropped by default (RAW_IP_OPT_IN=false), paired with a daily UTC rotating SHA-256 salt and detached city totals in geo_hits.",
        "Live omission guarantees are verifiable via GET /api/v1/privacy and kokumi privacy --table.",
      ],
      code: {
        lang: "sh",
        snippet: "kokumi health --site main",
      },
    },
    {
      heading: "Honest gaps for publishing teams",
      body: "Edge collection and IP verification are live today, while deeper editorial reporting is still in progress.",
      bullets: [
        "Per-page read-versus-cited correlation is not built yet; today you inspect verified agent reads and AI referrers separately.",
        "Read time and scroll depth are captured on raw view rows, with no per-page summary route yet.",
        "Multi-site rollups across multiple properties are planned; today each publication runs its own Worker, D1 database, and read token.",
      ],
    },
  ],
};
