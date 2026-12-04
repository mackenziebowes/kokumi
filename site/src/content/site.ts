import type { Cta } from "../domain/cta";
import type { CtaMode } from "../domain/cta";

export const site = {
  name: "Kokumi",
  ctaMode: "selfhost" as CtaMode,
  githubUrl: "https://github.com/mackenziebowes/kokumi",
  stars: null as number | null,
  deployUrl: null as string | null,
  demoSource: "fixture" as const,
  xUrl: null as string | null,
  linkedInUrl: null as string | null,
  beacon: "/visit.js" as string | null,
  legalEntity: "Mackenzie Bowes Services Inc.",
};

export function liveCta(cta: Cta): Cta {
  if (cta.event === "deploy_click" && site.deployUrl) return { ...cta, href: "/deploy" };
  return cta;
}
