import { Button } from "@/components/ui/button";
import { resolveCta, type CtaAudience } from "../domain/cta";
import { liveCta, site } from "../content/site";
import { eventAttrs } from "../ports/events";
import { PrimaryCta } from "./primary-cta";

export function CtaBand({ audience = "default", currentPath }: { audience?: CtaAudience; currentPath?: string }) {
  const secondary = liveCta(resolveCta(site.ctaMode, audience).secondary);
  const alt = currentPath && secondary.href === currentPath
    ? { href: "/docs/quickstart", label: "Read Quickstart", event: "quickstart_open" }
    : { href: secondary.href, label: secondary.label, event: secondary.event };
  return (
    <aside className="mt-12 flex flex-wrap items-center gap-3 border-t border-border pt-6">
      <PrimaryCta audience={audience} className="rounded-none" />
      <Button variant="ghost" className="rounded-none" asChild>
        <a href={alt.href} {...eventAttrs({ name: alt.event, label: alt.label })}>
          {alt.label}
        </a>
      </Button>
    </aside>
  );
}
