export type PrivacyRow = { name: string; keeps: string; omits: string };

export const privacyRows: PrivacyRow[] = [
  {
    name: "Edge counts",
    keeps:
      "One total per day, path, and kind of file (a page, a markdown twin, or llms.txt), one tag, the referring host, and who asked: a verified agent, a claimed agent, an unconfirmed browser, or unrecognised.",
    omits:
      "No IP, no user-agent text, no cookie, and no id. An agent is checked against the operator's published IP list during the request. That IP is not stored. The check is not by network or ASN.",
  },
  {
    name: "Same-site clicks",
    keeps:
      "The day, the page, the page on this site it came from, and a count. The source is a path only: no host, no query, and no fragment.",
    omits: "Nothing about the person.",
  },
  {
    name: "Beacon totals",
    keeps:
      "The day, the path, one tag, the referring host, and a count, added when the page script runs. This is the people total.",
    omits: "No IP, no user-agent text, no cookie, and no id. This is not a row about one reader.",
  },
  {
    name: "Reader views",
    keeps:
      "The day, path, referrer host, tag, device class (phone or desktop), short screen/language labels, time in view, scroll depth, and a 12-byte daily UTC rotating SHA-256 visitor key. Outside EU/EEA/UK/CH, ASN may be kept when configured; raw IP is stored only when RAW_IP_OPT_IN=true (false by default).",
    omits:
      "Zero cookies, zero user-agent text, and zero raw IP by default (RAW_IP_OPT_IN=false). The key uses SHA-256(VISITOR_SALT || UTC day || IP || UA) so identifiers expire every UTC midnight without extra cleanup jobs.",
  },
  {
    name: "Geo totals (geo_hits)",
    keeps: "Unlinked daily city, region, and country totals (day, country, region, city, n).",
    omits: "No visitor key, no IP, no path, no timestamp, and no foreign link back to reader views.",
  },
  {
    name: "Component events",
    keeps:
      "The page-load id, the day, the path, the component, where it sat, and what happened (seen, clicked, opened, closed, played, copied, or submitted), with a count and a time.",
    omits: "No new id, no IP, and no cookie. The row joins back to the reader view.",
  },
  {
    name: "Tool calls",
    keeps:
      "When a site uses a Kokumi tool: the day, the time, the tool, the public site name that was typed, the outcome, the verdict, the Turnstile result, who called, the visitor key, and the country. The key follows the same country rule as a reader view.",
    omits: "No IP. The IP is used only to rate-limit the call, and it is not written on the row.",
  },
];
