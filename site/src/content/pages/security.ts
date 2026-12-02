import type { PageCopy } from "../../domain/page-copy";

export const securityPage: PageCopy = {
  path: "/security",
  lead: "Kokumi enforces its privacy and security defaults in src/privacy.rs and exposes them live at GET /api/v1/privacy. No cookies, no raw IPs stored by default, and no hidden data collection.",
  sections: [
    {
      heading: "Storage isolation and cryptographic defaults",
      body: "Kokumi separates edge totals, reader views, and geography so no single table can rebuild a cross-day user profile.",
      bullets: [
        "Zero cookies and zero browser storage.",
        "Raw IP addresses are dropped by default (RAW_IP_OPT_IN=false).",
        "Daily visitor keys use a 12-byte hash of SHA-256(VISITOR_SALT || UTC_DAY || ip || ua) and stop matching at 00:00 UTC without a cleanup cron.",
        "Country, region, and city counts write to detached geo_hits rows (day, country, region, city, n) with no path, timestamp, IP, or visitor key.",
        "User-agent strings are inspected in RAM for classification and hashing, then discarded.",
      ],
    },
    {
      heading: "Access control, CORS, and abuse limits",
      body: "Every read route under /api/v1/* requires Authorization: Bearer <READ_TOKEN>. Cross-origin beacons default to * and can be restricted via ALLOWED_ORIGINS. Optional tool endpoints rate-limit callers per IP via TOOL_LIMIT and record Turnstile outcomes without writing caller IPs to D1.",
      code: {
        lang: "sh",
        snippet: 'curl -H "Authorization: Bearer $READ_TOKEN" https://analytics.example.com/api/v1/privacy\nkokumi privacy',
      },
    },
    {
      heading: "What Kokumi does and does not claim",
      body: '"No cookies" is true. "No raw IP stored by default" is true. "Banner exemption guaranteed automatically everywhere" is not true, because consent law depends on your jurisdiction and configuration. A reader can still be erased within the active UTC day window via kokumi forget-reader.',
    },
  ],
};
