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
      "Outside the EU, the EEA, the UK, and Switzerland: the IP, a salted visitor key, country, region, city, network name, network number (ASN), device class (phone or desktop), a short screen label, a short language label, the path, the tag, the referring host, the time, time in view, scroll depth, and a random id for that page load. Inside those places: the same page facts and the country code. The IP, the key, the region, the city, and the network are left empty.",
    omits:
      "No cookie, and no user-agent text. The key is the first 12 bytes of a SHA-256 of the site salt, the IP, and the user agent, written as hex. Two browsers on one IP are two keys. The page-load id lives in that page's memory, not in a cookie. If the site has no salt, or the request has no IP, the view is stored with no IP and no key.",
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
