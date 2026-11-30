import { privacyRows, type PrivacyRow } from "./privacy-rows";

export const privacyPath = "/features/privacy";

export type { PrivacyRow };
export type PrivacyClaim = { line: string; holds: boolean };
export type PrivacyLink = { href: string; label: string };
export type PrivacyFaq = { q: string; a: string };

export const privacyJob =
  "You want a count you can trust, and you want your readers told the truth about what is kept.";

export const privacyProblem =
  "Privacy analytics is often sold as three promises at once. Kokumi can keep only one of them while a reader view stores an IP address.";

export const privacySplit =
  "Kokumi writes two different records. Edge counts store no IP, no user-agent text, no cookie, and no id. Reader views from the page beacon keep the IP, a salted visitor key, rough location, network, and device. A reader can be forgotten.";

export const privacyClaims: PrivacyClaim[] = [
  { line: "No cookies", holds: true },
  { line: "No personal data", holds: false },
  { line: "No consent banner needed", holds: false },
];

export function claimSentence(claim: PrivacyClaim): string {
  return `"${claim.line}" is ${claim.holds ? "true" : "not true"}.`;
}

export { privacyRows };

export const privacyAbsent = [
  "Kokumi does not set a cookie, and it does not read one.",
  "The user-agent string is not stored. It is used to classify an edge request and, outside the countries above, to build the visitor key. Then it is dropped.",
  "Country, region, city, and network come from Cloudflare on the request. There is no third-party lookup.",
  "The read API can return reader-view rows, including the IP, to whoever holds the read token. That token does not belong in a browser.",
];

export const privacyDecision =
  "Reader views still store the raw IP outside those countries. An IP address is personal data. A key built from the IP is personal data too. The choice is still open: keep the raw IP, hash it and drop the raw value, or decide per site. Until that choice is made, this page will not say a banner is unnecessary.";

export const privacyForget =
  "A reader can be forgotten. The command is pagebook forget-reader. The salted visitor key is how that reader is picked out. It is not a cookie.";

export const privacyFaqs: PrivacyFaq[] = [
  {
    q: "Does Kokumi set a cookie?",
    a: "No. The visitor key is computed on the server from the salt, the IP, and the user agent. Nothing is stored in the browser.",
  },
  {
    q: "Does Kokumi store personal data?",
    a: "Yes. A reader view outside the EU, the EEA, the UK, and Switzerland keeps the IP. That is personal data, and so is the key built from it.",
  },
  {
    q: "Can I skip a consent banner?",
    a: "Not because of Kokumi. The raw IP is still stored, so a banner is not something this product can wave away.",
  },
  {
    q: "What about a reader in the EU?",
    a: "The page facts and the country code are stored. The IP, the visitor key, the region, the city, and the network are left empty. Readers elsewhere still have an IP on the row.",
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
  lines.push("", "## The IP decision", "", "Status: Needs a decision", "", privacyDecision, "", "## Forget a reader", "", privacyForget, "", "## Questions", "");
  for (const item of privacyFaqs) lines.push("", `### ${item.q}`, "", item.a);
  lines.push("", "## Related", "");
  for (const link of privacyLinks) lines.push(`- [${link.label}](${link.href})`);
  return `${lines.join("\n").trim()}\n`;
}
