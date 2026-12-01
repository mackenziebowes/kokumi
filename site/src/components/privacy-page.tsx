import { cueAttrs } from "../content/privacy-hypothesis";
import {
  claimSentence,
  privacyAbsent,
  privacyClaims,
  privacyDecision,
  privacyFaqs,
  privacyForget,
  privacyJob,
  privacyLinks,
  privacyProblem,
  privacySplit,
} from "../content/privacy";
import { eventAttrs } from "../ports/events";
import { CtaBand } from "./cta-band";
import { FaqList } from "./faq-list";
import { PrivacyStorageTable } from "./privacy-table";
import { StatusBadge } from "./status-badge";

export function PrivacyPage() {
  const docs = privacyLinks[0];
  const related = privacyLinks.slice(1);
  return (
    <div className="grid gap-10">
      <p className="text-base leading-7 text-foreground">{privacyJob}</p>

      <section className="grid gap-4 border-t border-border/60 pt-6" {...cueAttrs("hero")}>
        <h2 className="font-heading text-xl font-semibold text-[var(--sumi)]">What people expect</h2>
        <p className="leading-7 text-foreground">{privacyProblem}</p>
        <p className="leading-7 text-[var(--sumi-muted)]">{privacySplit}</p>
        <ul className="grid gap-3 md:grid-cols-3">
          {privacyClaims.map((claim) => (
            <li key={claim.line} className="border border-border bg-[var(--washi-card)] p-4 text-sm leading-6 text-[var(--sumi)]">
              {claimSentence(claim)}
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-3 border-t border-border/60 pt-6" {...cueAttrs("proof")}>
        <h2 className="font-heading text-xl font-semibold text-[var(--sumi)]">What is stored</h2>
        <PrivacyStorageTable />
      </section>

      <section className="grid gap-3 border-t border-border/60 pt-6">
        <h2 className="font-heading text-xl font-semibold text-[var(--sumi)]">What is not stored</h2>
        <ul className="grid gap-2.5 md:grid-cols-2">
          {privacyAbsent.map((item) => (
            <li key={item} className="border border-border bg-[var(--washi-card)] p-3.5 text-sm leading-6 text-[var(--sumi)]">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-4 border-t border-border/60 pt-6 md:grid-cols-2">
        <section className="grid content-start gap-2.5 border border-border bg-[var(--washi-card)] p-5">
          <h2 className="flex flex-wrap items-center gap-2 font-heading text-lg font-semibold text-[var(--sumi)]">
            <span>Zero raw IP default</span>
            <StatusBadge feature="privacy" />
          </h2>
          <p className="text-sm leading-6 text-[var(--sumi)]">{privacyDecision}</p>
        </section>

        <section className="grid content-start gap-2.5 border border-border bg-[var(--washi-card)] p-5">
          <h2 className="font-heading text-lg font-semibold text-[var(--sumi)]">Forget a reader</h2>
          <p className="text-sm leading-6 text-[var(--sumi)]">{privacyForget}</p>
        </section>
      </div>

      <section className="grid gap-3 border-t border-border/60 pt-6">
        <h2 className="font-heading text-xl font-semibold text-[var(--sumi)]">Questions</h2>
        <FaqList items={privacyFaqs} />
      </section>

      <section className="grid gap-3 border-t border-border/60 pt-6">
        <h2 className="font-heading text-xl font-semibold text-[var(--sumi)]">Related</h2>
        <ul className="grid gap-2 text-sm sm:grid-cols-2">
          {related.map((link) => (
            <li key={link.href}>
              <a href={link.href} className="underline underline-offset-4">{link.label}</a>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid justify-items-start gap-4" {...cueAttrs("cta")}>
        {docs ? (
          <a
            href={docs.href}
            data-slot="button"
            {...eventAttrs({ name: "cta_click", label: docs.label, feature: "privacy" })}
            className="inline-flex min-h-10 items-center justify-center border border-[var(--basalt-hair)] bg-[var(--basalt)] px-5 py-2 font-mono text-xs font-medium text-[var(--basalt-ink)] no-underline transition-colors hover:bg-[var(--basalt-elevated)]"
          >
            {docs.label}
          </a>
        ) : null}
        <CtaBand />
      </section>
    </div>
  );
}
