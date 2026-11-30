import { Button } from "@/components/ui/button";
import { resolveCta, type CtaAudience } from "../domain/cta";
import { liveCta, site } from "../content/site";
import { eventAttrs } from "../ports/events";
import { PrimaryCta } from "./primary-cta";

export function CtaBand({ audience = "default" }: { audience?: CtaAudience }) {
  const secondary = liveCta(resolveCta(site.ctaMode, audience).secondary);
  return (
    <aside className="mt-12 flex flex-wrap items-center gap-3 border-t border-border pt-6">
      <PrimaryCta audience={audience} />
      <Button variant="ghost" asChild>
        <a href={secondary.href} {...eventAttrs({ name: secondary.event, label: secondary.label })}>
          {secondary.label}
        </a>
      </Button>
    </aside>
  );
}
