import type { CopyRun, DocSection, DocSpec } from "../domain/doc-page";
import type { CueSlot } from "../domain/page-hypothesis";
import { eventAttrs } from "../ports/events";
import { CtaBand } from "./cta-band";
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
      return <code key={i} className="rounded bg-muted px-1.5 py-0.5 text-[0.9em]">{run.text}</code>;
    }
    return <span key={i}>{run.text}</span>;
  });
}

function SectionView({ section, attrs }: { section: DocSection; attrs: Record<string, string> }) {
  return (
    <section id={section.id} className="grid gap-3" {...attrs}>
      <h2 className="text-xl font-semibold tracking-tight">{section.heading}</h2>
      {section.paragraphs.map((p, i) => (
        <p key={i} className="leading-7 text-foreground/90"><Runs runs={p} /></p>
      ))}
      {section.code ? (
        <pre className="overflow-x-auto rounded-md border border-border bg-muted p-3 text-[13px] leading-5">
          <code>{section.code.content.trimEnd()}</code>
        </pre>
      ) : null}
      {section.table ? (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-muted/60">
              <tr>
                {section.table.headers.map((h) => (
                  <th key={h} className="border-b border-border px-3 py-2 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.table.rows.map((row, r) => (
                <tr key={r} className="border-b border-border/60 last:border-0">
                  {row.map((cell, c) => (
                    <td key={c} className="px-3 py-2 align-top">{cell}</td>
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

export function DocPage({ spec, cue }: { spec: DocSpec; cue: (slot: CueSlot) => Record<string, string> }) {
  return (
    <div className="grid gap-8">
      <section {...cue("hero")}>
        <p className="text-base leading-7 text-muted-foreground"><Runs runs={spec.lead} /></p>
      </section>
      {spec.sections.map((section, idx) => (
        <SectionView key={section.id} section={section} attrs={idx === 0 ? cue("proof") : {}} />
      ))}
      {spec.related.length ? (
        <section className="grid gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Related</h2>
          <ul className="grid gap-1 text-sm">
            {spec.related.map((r) => (
              <li key={r.href}><a href={r.href} className="underline underline-offset-4">{r.label}</a></li>
            ))}
          </ul>
        </section>
      ) : null}
      <section {...cue("cta")}>
        <CtaBand />
      </section>
    </div>
  );
}
