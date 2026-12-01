import { Button } from "@/components/ui/button";
import { resolveCta, type CtaAudience } from "../domain/cta";
import { liveCta, site } from "../content/site";
import { eventAttrs } from "../ports/events";

export function PrimaryCta({
  audience = "default",
  short = false,
  tone = "default",
  className,
}: {
  audience?: CtaAudience;
  short?: boolean;
  tone?: "default" | "on-basalt";
  className?: string;
}) {
  const cta = liveCta(resolveCta(site.ctaMode, audience).primary);
  const basaltClass = tone === "on-basalt"
    ? "bg-[var(--washi)] text-[var(--sumi)] hover:bg-[var(--washi-card)]"
    : "";
  return (
    <Button asChild className={[basaltClass, className].filter(Boolean).join(" ")}>
      <a href={cta.href} {...eventAttrs({ name: cta.event, label: cta.label })}>
        {short ? cta.shortLabel : cta.label}
      </a>
    </Button>
  );
}
