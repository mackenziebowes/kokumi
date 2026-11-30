import { Button } from "@/components/ui/button";
import type { CtaMode } from "../domain/cta";
import { cueAttrs } from "../content/pricing-hypothesis";
import {
  cloudflareBills,
  cloudflareNote,
  hostedAbsent,
  hostedWaitlistNote,
  pricingFaqs,
  pricingLead,
  pricingLinks,
  selfHostBody,
  selfHostPrice,
  waitlistCta,
} from "../content/pricing";
import { site } from "../content/site";
import { eventAttrs } from "../ports/events";
import { CtaBand } from "./cta-band";
import { StatusBadge } from "./status-badge";

export function PricingPage({ mode = site.ctaMode }: { mode?: CtaMode } = {}) {
  const wait = waitlistCta(mode);
  const faqs = pricingFaqs(mode);
  return (
    <div className="grid gap-10">
      <header className="grid gap-3" {...cueAttrs("hero")}>
        {pricingLead.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </header>
      <section className="grid gap-3" {...cueAttrs("proof")} aria-labelledby="pricing-self-host">
        <h2 id="pricing-self-host" className="text-lg font-semibold">Self-host</h2>
        <p className="text-3xl font-semibold tracking-tight">{selfHostPrice}</p>
        <p>{selfHostBody}</p>
        <p>{cloudflareNote}</p>
        <ul className="grid gap-1">
          {cloudflareBills.map((bill) => (
            <li key={bill.href}>
              <a href={bill.href}>{bill.label}</a>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3" aria-labelledby="pricing-hosted">
        <h2 id="pricing-hosted" className="flex flex-wrap items-center gap-2 text-lg font-semibold">
          Hosted
          <StatusBadge feature="hosted" />
        </h2>
        <p>{hostedAbsent}</p>
        {wait ? (
          <>
            <p>{hostedWaitlistNote}</p>
            <Button asChild>
              <a href={wait.href} {...eventAttrs({ name: wait.event, label: wait.label, feature: "hosted" })}>
                {wait.label}
              </a>
            </Button>
          </>
        ) : null}
      </section>
      <section className="grid gap-1" aria-labelledby="pricing-questions">
        <h2 id="pricing-questions" className="text-lg font-semibold">Questions</h2>
        {faqs.map((item) => (
          <details key={item.q} className="border-b py-3">
            <summary className="cursor-pointer font-medium">{item.q}</summary>
            <p className="mt-2 text-sm">{item.a}</p>
          </details>
        ))}
      </section>
      <section className="grid gap-3" aria-labelledby="pricing-related">
        <h2 id="pricing-related" className="text-lg font-semibold">Related</h2>
        <ul className="grid gap-1">
          {pricingLinks.map((link) => (
            <li key={link.href}><a href={link.href}>{link.label}</a></li>
          ))}
        </ul>
      </section>
      <section {...cueAttrs("cta")}>
        <CtaBand />
      </section>
    </div>
  );
}
