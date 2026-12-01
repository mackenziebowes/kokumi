import type { CopyRun, DocSection, DocSpec } from "../domain/doc-page";
import type { CueSlot } from "../domain/page-hypothesis";
import { eventAttrs } from "../ports/events";
import { CtaBand } from "./cta-band";
import { DocCode } from "./doc-code";
import { DocTwinBar } from "./doc-twin-bar";
import { StatusBadge } from "./status-badge";

function Runs({ runs }: { runs: CopyRun[] }) {
  return runs.map((run, i) => {
    if (typeof run === "string") return <span key={i}>{run}</span>;
    if (run.href) {
      const attrs = run.href === "/deploy" ? eventAttrs({ name: "deploy_click", label: "Doc deploy link" }) : {};
      return (
        <span key={i}>
          <a href={run.href} className="underline underline-offset-4" {...attrs}>{run.text}</a>
          {run.feature ? <> <StatusBadge feature={run.feature} /></> : null}
        </span>
      );
    }
    if (run.code) {
      return (
        <code key={i} className="border border-border/70 bg-[var(--washi-card)] px-1.5 py-0.5 font-mono text-[0.88em]">
          {run.text}
        </code>
      );
    }
    return <span key={i}>{run.text}</span>;
  });
}

export function DocSectionView({ section, attrs }: { section: DocSection; attrs?: Record<string, string> }) {
  return (
    <section id={section.id} className="grid min-w-0 scroll-mt-28 gap-3 border-t border-border/60 pt-6 first:border-0 first:pt-0 lg:scroll-mt-20" {...(attrs ?? {})}>
      <h2 className="group flex items-center gap-2 text-xl font-semibold tracking-tight">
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
        <p key={i} className="leading-7 text-foreground"><Runs runs={p} /></p>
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
      <p className="text-base leading-7 text-muted-foreground"><Runs runs={spec.lead} /></p>
      {hideTwinBar ? null : <DocTwinBar path={spec.path} />}
    </section>
  );
}

export function DocTail({ related, ctaAttrs }: {
  related: DocSpec["related"];
  ctaAttrs?: Record<string, string>;
}) {
  return (
    <>
      {related.length ? (
        <section className="grid gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Related</h2>
          <ul className="grid gap-1 text-sm">
            {related.map((r) => (
              <li key={r.href}><a href={r.href} className="underline underline-offset-4">{r.label}</a></li>
            ))}
          </ul>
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
      {spec.sections.map((section, idx) => (
        <DocSectionView key={section.id} section={section} attrs={idx === 0 ? cue("proof") : {}} />
      ))}
      <DocTail related={spec.related} ctaAttrs={cue("cta")} />
    </div>
  );
}
