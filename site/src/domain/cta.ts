export const ctaModes = ["selfhost", "waitlist", "hosted", "both"] as const;
export type CtaMode = (typeof ctaModes)[number];

export const ctaAudiences = [
  "default",
  "writers",
  "publishers",
  "small-business",
  "agencies",
  "developers",
] as const;
export type CtaAudience = (typeof ctaAudiences)[number];

export type CtaEvent = "deploy_click" | "demo_open" | "waitlist_submit" | "cta_click";

export type Cta = {
  label: string;
  shortLabel: string;
  href: string;
  event: CtaEvent;
};

const deploy: Cta = {
  label: "Deploy free on your Cloudflare",
  shortLabel: "Deploy",
  href: "/docs/quickstart",
  event: "deploy_click",
};

const demo: Cta = {
  label: "See the live demo",
  shortLabel: "Demo",
  href: "/demo",
  event: "demo_open",
};

const waitlist: Cta = {
  label: "Join the hosted waitlist",
  shortLabel: "Join",
  href: "/waitlist",
  event: "waitlist_submit",
};

const startHosted: Cta = {
  label: "Start free",
  shortLabel: "Start",
  href: "/signup",
  event: "cta_click",
};

const selfHost: Cta = {
  label: "Self-host instead",
  shortLabel: "Self-host",
  href: "/docs/quickstart",
  event: "deploy_click",
};

export type CtaPair = { primary: Cta; secondary: Cta };

export function resolveCta(mode: CtaMode, audience: CtaAudience = "default"): CtaPair {
  const prefersWaitlist = audience === "small-business" || audience === "agencies";
  if (prefersWaitlist && (mode === "selfhost" || mode === "both")) {
    return { primary: waitlist, secondary: deploy };
  }
  switch (mode) {
    case "selfhost":
      return { primary: deploy, secondary: demo };
    case "waitlist":
      return { primary: waitlist, secondary: demo };
    case "hosted":
      return { primary: startHosted, secondary: selfHost };
    case "both":
      return { primary: deploy, secondary: waitlist };
    default:
      throw new Error(`Unhandled CTA mode: ${String(mode)}`);
  }
}
