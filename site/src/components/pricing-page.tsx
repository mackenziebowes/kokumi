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
import { FaqList } from "./faq-list";
import { StatusBadge } from "./status-badge";

export function PricingPage({ mode = site.ctaMode }: { mode?: CtaMode } = {}) {
  const wait = waitlistCta(mode);
  const faqs = pricingFaqs(mode);
  return (
    <div className="grid gap-10">
      <header className="grid gap-3 text-base leading-7 text-foreground" {...cueAttrs("hero")}>
        {pricingLead.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        <section
          className="grid content-between gap-4 border border-border border-t-2 border-t-[var(--band-verified-ink)] bg-[var(--washi-card)] p-5"
          {...cueAttrs("proof")}
          aria-labelledby="pricing-self-host"
        >
          <div className="grid gap-3">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <h2 id="pricing-self-host" className="font-heading text-xl font-semibold text-[var(--sumi)]">Self-host</h2>
              <span className="border border-[oklch(0.49_0.095_162/45%)] bg-[oklch(0.74_0.105_162/16%)] px-2 py-0.5 font-mono text-xs font-medium text-[var(--band-verified-ink)]">
                Live
              </span>
            </div>
            <p className="telemetry-num font-heading text-4xl font-semibold tracking-tight text-[var(--sumi)]">{selfHostPrice}</p>
            <p className="text-sm leading-6 text-[var(--sumi)]">{selfHostBody}</p>
            <p className="text-sm leading-6 text-[var(--sumi-muted)]">{cloudflareNote}</p>
          </div>
          <ul className="grid gap-1.5 border-t border-border/60 pt-3 font-mono text-xs">
            {cloudflareBills.map((bill) => (
              <li key={bill.href}>
                <a href={bill.href} className="underline underline-offset-4">{bill.label}</a>
              </li>
            ))}
          </ul>
        </section>

        <section
          className="grid content-between gap-4 border border-border bg-[var(--washi-card)] p-5"
          aria-labelledby="pricing-hosted"
        >
          <div className="grid gap-3">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <h2 id="pricing-hosted" className="font-heading text-xl font-semibold text-[var(--sumi)]">Hosted</h2>
              <StatusBadge feature="hosted" />
            </div>
            <p className="text-sm leading-6 text-[var(--sumi)]">{hostedAbsent}</p>
            {wait ? <p className="text-sm leading-6 text-[var(--sumi-muted)]">{hostedWaitlistNote}</p> : null}
          </div>
          {wait ? (
            <div className="border-t border-border/60 pt-3">
              <a
                href={wait.href}
                {...eventAttrs({ name: wait.event, label: wait.label, feature: "hosted" })}
                className="inline-flex min-h-9 items-center justify-center border border-border bg-[var(--washi)] px-4 py-2 font-mono text-xs font-medium text-[var(--sumi)] no-underline transition-colors hover:border-[var(--sumi-muted)]"
              >
                {wait.label}
              </a>
            </div>
          ) : null}
        </section>
      </div>

      <section className="grid gap-3 border-t border-border/60 pt-6" aria-labelledby="pricing-questions">
        <h2 id="pricing-questions" className="font-heading text-xl font-semibold text-[var(--sumi)]">Questions</h2>
        <FaqList items={faqs} />
      </section>

      <section className="grid gap-3 border-t border-border/60 pt-6" aria-labelledby="pricing-related">
        <h2 id="pricing-related" className="font-heading text-xl font-semibold text-[var(--sumi)]">Related</h2>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {pricingLinks.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="underline underline-offset-4">{link.label}</a>
            </li>
          ))}
        </ul>
      </section>

      <section {...cueAttrs("cta")}>
        <CtaBand />
      </section>
    </div>
  );
}
