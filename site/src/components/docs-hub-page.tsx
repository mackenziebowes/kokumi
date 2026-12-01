import { boundaryNote, triageCards } from "../content/docs-hub";

export function TriageRouter() {
  return (
    <section aria-labelledby="triage-h" className="grid gap-4">
      <h2 id="triage-h" className="font-heading text-xl font-semibold tracking-tight text-[var(--sumi)]">
        Start from your situation
      </h2>
      <p className="max-w-3xl text-sm leading-6 text-muted-foreground">{boundaryNote}</p>
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {triageCards.map((c) => (
          <li key={c.id} className="grid">
            <a
              href={c.href}
              className="grid content-start gap-2 border border-border bg-[var(--washi-card)] p-4 no-underline hover:border-[var(--sumi-muted)]"
            >
              <span className="font-heading text-base font-semibold text-[var(--sumi)]">{c.title}</span>
              <span className="text-sm text-[var(--sumi)]">{c.constraint}</span>
              <span className="text-sm text-muted-foreground">{c.gets}</span>
              <span className="font-mono text-xs text-[var(--sumi-muted)]">{c.href}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
