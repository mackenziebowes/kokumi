import { resolveCta, type Cta, type CtaMode } from "../domain/cta";
import { statusLabel } from "../domain/status";
import { featureByKey } from "./features";
import { site } from "./site";

export const pricingPath = "/pricing";

export const pricingDescription =
  "Self-host Kokumi for free under the MIT license. Any bill is your own Cloudflare plan. Hosted Kokumi does not exist.";

export const pricingLead = [
  "Self-host is free. The license is MIT. You deploy Kokumi on your own Cloudflare account, and Kokumi does not send a bill.",
  "The cost is that account's Cloudflare plan. Workers run the collector. D1 stores the rows. This page links to Cloudflare's prices and does not copy them.",
];

export const selfHostPrice = "Free";

export const selfHostBody =
  "Kokumi has one price for self-host: free. There is no second Kokumi plan. The MIT license is in the repository. You can read the code, run it, and change it.";

export const cloudflareNote =
  "Any bill is Cloudflare's, on the plan already on your account. Kokumi does not choose that plan and does not add a charge. Limits on that plan apply, and they are written on Cloudflare's site.";

export const cloudflareBills = [
  {
    href: "https://developers.cloudflare.com/workers/platform/pricing/",
    label: "Cloudflare Workers pricing",
  },
  {
    href: "https://developers.cloudflare.com/d1/platform/pricing/",
    label: "Cloudflare D1 pricing",
  },
];

export const hostedAbsent =
  "Hosted Kokumi does not exist. There is no hosted plan and no hosted price.";

export const hostedWaitlistNote =
  "The waitlist is only a list. Joining it is not a purchase, and it does not set a price.";

export function waitlistCta(mode: CtaMode): Cta | undefined {
  const pair = resolveCta(mode);
  if (pair.primary.href === "/waitlist") return pair.primary;
  if (pair.secondary.href === "/waitlist") return pair.secondary;
  return undefined;
}

export type PricingFaq = { q: string; a: string };

export function pricingFaqs(mode: CtaMode): PricingFaq[] {
  const hosted = waitlistCta(mode) ? `${hostedAbsent} ${hostedWaitlistNote}` : hostedAbsent;
  return [
    {
      q: "What does Kokumi cost?",
      a: "Self-host is free. Kokumi does not charge for the software. Any bill is your Cloudflare plan.",
    },
    {
      q: "Is there a paid Kokumi plan?",
      a: "No. The only Kokumi price is free, for self-host.",
    },
    {
      q: "What does hosted cost?",
      a: hosted,
    },
    {
      q: "Which Cloudflare plan do I need?",
      a: "Kokumi does not require a particular plan. Read Cloudflare's pages for Workers and for D1. This site does not repeat their numbers.",
    },
    {
      q: "What license is the code under?",
      a: "MIT. The license file is in the repository.",
    },
  ];
}

export const pricingLinks = [
  { href: "/docs/quickstart", label: "Quickstart" },
  { href: "/docs/self-hosting", label: "Self-hosting" },
  { href: "/open-source", label: "Open source" },
  { href: `${site.githubUrl}/blob/master/LICENSE`, label: "MIT license" },
  { href: "/features/privacy", label: "Privacy" },
];

export function pricingMarkdown(mode: CtaMode = site.ctaMode): string {
  const hosted = featureByKey("hosted");
  const wait = waitlistCta(mode);
  const lines = [...pricingLead, "", "## Self-host", "", selfHostPrice, "", selfHostBody, "", cloudflareNote, ""];
  for (const bill of cloudflareBills) lines.push(`- [${bill.label}](${bill.href})`);
  lines.push("", "## Hosted", "", `Status: ${statusLabel[hosted.status]}`, "", hostedAbsent, "");
  if (wait) lines.push(hostedWaitlistNote, "", `[${wait.label}](${wait.href})`, "");
  lines.push("## Questions", "");
  for (const item of pricingFaqs(mode)) lines.push(`### ${item.q}`, "", item.a, "");
  lines.push("## Related", "");
  for (const link of pricingLinks) lines.push(`- [${link.label}](${link.href})`);
  return `${lines.join("\n").trim()}\n`;
}
