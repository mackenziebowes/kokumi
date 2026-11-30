import { Button } from "@/components/ui/button";
import { resolveCta, type CtaAudience } from "../domain/cta";
import { liveCta, site } from "../content/site";
import { eventAttrs } from "../ports/events";

export function PrimaryCta({
  audience = "default",
  short = false,
  className,
}: {
  audience?: CtaAudience;
  short?: boolean;
  className?: string;
}) {
  const cta = liveCta(resolveCta(site.ctaMode, audience).primary);
  return (
    <Button asChild className={className}>
      <a href={cta.href} {...eventAttrs({ name: cta.event, label: cta.label })}>
        {short ? cta.shortLabel : cta.label}
      </a>
    </Button>
  );
}
