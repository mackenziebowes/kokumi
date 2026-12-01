import { privacyRows, type PrivacyRow } from "./privacy-rows";

export const privacyPath = "/features/privacy";

export type { PrivacyRow };
export type PrivacyClaim = { line: string; holds: boolean };
export type PrivacyLink = { href: string; label: string };
export type PrivacyFaq = { q: string; a: string };

export const privacyJob =
  "You want a count you can trust, and you want your readers told the truth about what is kept.";

export const privacyProblem =
  "Privacy claims fail when products promise magic instead of publishing their schema. Kokumi states exact defaults in src/privacy.rs and exposes them live via GET /api/v1/privacy.";

export const privacySplit =
  "Kokumi separates three storage streams. Edge counts store no IP, no user-agent text, no cookie, and no id. Reader views drop raw IPs by default (RAW_IP_OPT_IN=false) and compute a 12-byte SHA-256 key from a daily UTC rotating salt. City and region totals detach into unlinked geo_hits rows. A reader can be forgotten.";

export const privacyClaims: PrivacyClaim[] = [
  { line: "No cookies", holds: true },
  { line: "No raw IP stored by default", holds: true },
  { line: "Banner exemption guaranteed automatically everywhere", holds: false },
];

export function claimSentence(claim: PrivacyClaim): string {
  return `"${claim.line}" is ${claim.holds ? "true" : "not true"}.`;
}

export { privacyRows };

export const privacyAbsent = [
  "Kokumi does not set a cookie, and it does not read one.",
  "Raw IP addresses are dropped by default (RAW_IP_OPT_IN=false). Only an explicit opt-in flag in deployment config persists raw IPs.",
  "The user-agent string is not stored. It is checked in RAM to classify an edge request or derive the daily visitor key, then dropped.",
  "Country, region, and city come from Cloudflare headers on the request and write into unlinked geo_hits rather than individual reader rows.",
];

export const privacyDecision =
  "Enforced in src/privacy.rs: RAW_IP_OPT_IN is false by default, visitor keys rotate automatically every midnight UTC via SHA-256(VISITOR_SALT || UTC_DAY || ip || ua), and geo_hits detaches city counts from reader rows. Inspect live deployment state via GET /api/v1/privacy or kokumi privacy.";

export const privacyForget =
  "A reader can still be forgotten on demand within the active day window via kokumi forget-reader (or Legacy pagebook forget-reader), keyed on the daily rotating hash rather than a cookie.";

export const privacyFaqs: PrivacyFaq[] = [
  {
    q: "Does Kokumi set a cookie?",
    a: "No. Nothing is stored in cookies or browser storage. Daily visitor keys are derived on the Worker in memory.",
  },
  {
    q: "Does Kokumi store raw IP addresses?",
    a: "No, not by default. RAW_IP_OPT_IN defaults to false in src/privacy.rs. Both edge hits and reader views drop the raw IP unless an operator opts in.",
  },
  {
    q: "Why does the daily visitor key expire at midnight UTC?",
    a: "Each hash includes the UTC YYYY-MM-DD date string inside the SHA-256 input, so yesterday's keys stop matching at 00:00 UTC without needing a cron wipe.",
  },
  {
    q: "How are city and country reports built without tracking people?",
    a: "Geographic counts write into detached geo_hits rows keyed only by day, country, region, city, and count, with zero path, timestamp, or visitor key.",
  },
];

export const privacyLinks: PrivacyLink[] = [
  { href: "/docs/data-and-privacy", label: "Read the data docs" },
  { href: "/features/edge-analytics", label: "People vs agents at the edge" },
  { href: "/vs/umami", label: "Kokumi vs Umami" },
  { href: "/vs/plausible", label: "Kokumi vs Plausible" },
  { href: "/vs/google-analytics", label: "Kokumi vs Google Analytics" },
  { href: "/legal/privacy", label: "Privacy policy for this site" },
];

export function privacyMarkdown(): string {
  const lines = [
    privacyJob,
    "",
    privacyProblem,
    "",
    privacySplit,
    "",
    ...privacyClaims.map(claimSentence),
    "",
    "## What is stored",
    "",
  ];
  for (const row of privacyRows) {
    lines.push(`### ${row.name}`, "", row.keeps, "", `Not kept: ${row.omits}`, "");
  }
  lines.push("## What is not stored", "");
  for (const item of privacyAbsent) lines.push(`- ${item}`);
  lines.push("", "## Zero raw IP default", "", "Status: Live", "", privacyDecision, "", "## Forget a reader", "", privacyForget, "", "## Questions", "");
  for (const item of privacyFaqs) lines.push("", `### ${item.q}`, "", item.a);
  lines.push("", "## Related", "");
  for (const link of privacyLinks) lines.push(`- [${link.label}](${link.href})`);
  return `${lines.join("\n").trim()}\n`;
}
