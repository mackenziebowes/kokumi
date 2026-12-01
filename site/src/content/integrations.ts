import type { IntegrationKind } from "../domain/route";

export type { IntegrationKind };

export type IntegrationRecord = {
  slug: string;
  name: string;
  kind: IntegrationKind;
};

export const integrations: IntegrationRecord[] = [
  { slug: "astro", name: "Astro", kind: "framework" },
  { slug: "nextjs", name: "Next.js", kind: "framework" },
  { slug: "hugo", name: "Hugo", kind: "framework" },
  { slug: "html", name: "HTML", kind: "framework" },
  { slug: "cloudflare-pages", name: "Cloudflare Pages", kind: "framework" },
  { slug: "slack", name: "Slack", kind: "notify" },
  { slug: "email", name: "Email", kind: "notify" },
  { slug: "cli", name: "CLI & Skills", kind: "agent" },
];
