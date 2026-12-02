import type { DocSection, DocSpec } from "../domain/doc-page";
import type { CueSlot } from "../domain/page-hypothesis";
import { CtaBand } from "./cta-band";
import { DocCode } from "./doc-code";
import { DocRuns } from "./doc-runs";
import { DocTwinBar } from "./doc-twin-bar";
import { FaqList } from "./faq-list";
import { KeyFactsStrip } from "./key-facts-strip";
import { RelatedCards } from "./related-cards";

export function DocSectionView({ section, attrs }: { section: DocSection; attrs?: Record<string, string> }) {
  return (
    <section id={section.id} className="grid min-w-0 scroll-mt-28 gap-3 border-t border-border/60 pt-6 first:border-0 first:pt-0 lg:scroll-mt-20" {...(attrs ?? {})}>
      <h2 className="group flex items-center gap-2 font-heading text-xl font-semibold tracking-tight text-[var(--sumi)]">
        <span>{section.heading}</span>
        <a
          href={`#${section.id}`}
          data-copy-anchor={section.id}
          aria-label={`Copy link to ${section.heading}`}
          className="font-mono text-sm font-normal no-underline"
        >
          <span className="text-[var(--sumi-muted)] transition-colors hover:text-[var(--band-human-ink)]">#</span>
        </a>
      </h2>
      {section.paragraphs.map((p, i) => (
        <p key={i} className="leading-7 text-foreground"><DocRuns runs={p} /></p>
      ))}
      {section.code ? (
        <DocCode
          lang={section.code.lang}
          code={section.code.content}
          scope={section.code.scope}
          placeholders={section.code.placeholders}
          expectedSignal={section.code.expectedSignal}
        />
      ) : null}
      {section.table ? (
        <div className="overflow-x-auto border border-border bg-[var(--washi-card)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-[var(--washi)] font-mono text-xs text-muted-foreground">
              <tr>
                {section.table.headers.map((h) => (
                  <th key={h} className="border-b border-border px-4 py-2.5 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.table.rows.map((row, r) => (
                <tr key={r} className="border-b border-border/60 last:border-0">
                  {row.map((cell, c) => (
                    <td key={c} className="px-4 py-2.5 align-top">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

export function DocLead({ spec, cueAttrs, hideTwinBar = false }: {
  spec: DocSpec;
  cueAttrs?: Record<string, string>;
  hideTwinBar?: boolean;
}) {
  return (
    <section {...(cueAttrs ?? {})} className="grid gap-4">
      <p className="text-base leading-7 text-muted-foreground"><DocRuns runs={spec.lead} /></p>
      {hideTwinBar ? null : <DocTwinBar path={spec.path} />}
    </section>
  );
}

export function DocTail({ related, faqs, ctaAttrs }: {
  related: DocSpec["related"];
  faqs?: DocSpec["faqs"];
  ctaAttrs?: Record<string, string>;
}) {
  return (
    <>
      {faqs?.length ? (
        <section className="grid gap-3 border-t border-border/60 pt-6">
          <h2 className="font-heading text-xl font-semibold tracking-tight text-[var(--sumi)]">Questions</h2>
          <FaqList items={faqs} />
        </section>
      ) : null}
      {related.length ? (
        <section className="grid gap-3 border-t border-border/60 pt-6">
          <h2 className="font-heading text-xl font-semibold tracking-tight text-[var(--sumi)]">Related</h2>
          <RelatedCards links={related} />
        </section>
      ) : null}
      <section {...(ctaAttrs ?? {})}>
        <CtaBand />
      </section>
    </>
  );
}

export function DocPage({
  spec,
  cue,
  hideTwinBar = false,
}: {
  spec: DocSpec;
  cue: (slot: CueSlot) => Record<string, string>;
  hideTwinBar?: boolean;
}) {
  return (
    <div className="grid min-w-0 gap-8">
      <DocLead spec={spec} cueAttrs={cue("hero")} hideTwinBar={hideTwinBar} />
      <KeyFactsStrip facts={spec.keyFacts} />
      {spec.sections.map((section, idx) => (
        <DocSectionView key={section.id} section={section} attrs={idx === 0 ? cue("proof") : {}} />
      ))}
      <DocTail related={spec.related} faqs={spec.faqs} ctaAttrs={cue("cta")} />
    </div>
  );
}
