import type { CompareEdge, Sourced, VsDoc } from "../domain/compare";
import { partialWin, registryRule } from "../content/vs-shared";

export function VsSources({ cell }: { cell: Sourced }) {
  return (
    <p className="text-xs text-[var(--sumi-muted)]">
      Checked {cell.checkedOn}.{" "}
      {cell.sources.map((source, index) => (
        <span key={source.href}>
          {index > 0 ? ", " : null}
          <a href={source.href} className="underline underline-offset-4">{source.label}</a>
        </span>
      ))}
    </p>
  );
}

export function VsVerdictChip({ edge, themName }: { edge: CompareEdge; themName: string }) {
  const meta =
    edge === "kokumi"
      ? { dot: "bg-[var(--band-verified-ink)]", label: "Kokumi" }
      : edge === "them"
        ? { dot: "bg-[var(--band-claimed-ink)]", label: themName }
        : { dot: "bg-[var(--band-human-ink)]", label: "Split" };

  return (
    <span className="inline-flex items-center gap-1.5 border border-border bg-[var(--washi)] px-2 py-0.5 font-mono text-xs text-[var(--sumi)]">
      <span className={`size-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function VsDecisionBox({
  doc,
  markAttrs,
}: {
  doc: VsDoc;
  markAttrs: Record<string, string>;
}) {
  return (
    <header className="grid gap-4 md:grid-cols-2" {...markAttrs}>
      <section className="grid content-start gap-2.5 border border-border bg-[var(--washi-card)] p-5">
        <h2 className="font-heading text-base font-semibold text-[var(--sumi)]">
          Stay on {doc.name} if
        </h2>
        <p className="text-sm leading-6 text-[var(--sumi)]">{doc.stay}</p>
      </section>

      <section className="grid content-start gap-2.5 border border-border border-t-2 border-t-[var(--band-verified-ink)] bg-[var(--washi-card)] p-5">
        <h2 className="font-heading text-base font-semibold text-[var(--sumi)]">
          Switch to Kokumi if
        </h2>
        <p className="text-sm leading-6 text-[var(--sumi)]">{doc.switchTo}</p>
        <p className="border-t border-border/60 pt-2.5 text-xs leading-5 text-[var(--sumi-muted)]">
          {registryRule}
        </p>
      </section>
    </header>
  );
}

export function VsEdgeSummary({ doc }: { doc: VsDoc }) {
  const groups = [
    ["them", `Where ${doc.name} is ahead`],
    ["kokumi", "Where Kokumi is ahead"],
    ["split", "Each does a different half"],
  ] as const;

  return (
    <section className="grid gap-3">
      <div className="grid gap-3 md:grid-cols-3">
        {groups.map(([edge, title]) => (
          <div key={edge} className="grid content-start gap-2 border border-border bg-[var(--washi-card)] p-4">
            <h2 className="font-heading text-base font-semibold text-[var(--sumi)]">{title}</h2>
            <ul className="grid list-disc gap-1.5 pl-4 text-sm text-[var(--sumi)]">
              {doc.rows.filter((row) => row.edge === edge).map((row) => (
                <li key={row.id}>{row.criterion}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="text-sm text-[var(--sumi-muted)]">{partialWin}</p>
    </section>
  );
}
