import { auditCards, codexJumps, machineLinks, onboardingTrack } from "../content/docs-hub";
import { formatTokens } from "../domain/doc-loadout";

const card = "grid content-start gap-2 border border-border bg-[var(--washi-card)] p-5";
const h2 = "font-heading text-xl font-semibold tracking-tight text-[var(--sumi)]";
const mono = "font-mono text-xs text-[var(--sumi-muted)]";

export function OnboardingTrack() {
  return (
    <section aria-labelledby="track-h" className="grid gap-4">
      <h2 id="track-h" className={h2}>Onboarding track</h2>
      <ol className="grid gap-4 md:grid-cols-2">
        {onboardingTrack.map((s) => (
          <li key={s.href} className={card}>
            <span className="telemetry-num font-mono text-xs font-semibold text-[var(--sumi-muted)]">
              {String(s.step).padStart(2, "0")}
            </span>
            <a href={s.href} className="font-heading text-lg font-semibold text-[var(--sumi)] underline-offset-4 hover:underline">
              {s.title}
            </a>
            <p className="text-sm leading-6 text-muted-foreground">{s.summary}</p>
            <code className={`${mono} break-words`}>Done when: {s.doneGate}</code>
            <a href={`${s.href}.md`} className={`${mono} underline underline-offset-4`}>{s.href}.md</a>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function AuditTrack() {
  return (
    <section aria-labelledby="audit-h" className="grid gap-4">
      <h2 id="audit-h" className={h2}>Audit and source</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {auditCards.map((c) => (
          <div key={c.href} className={card}>
            <a href={c.href} className="font-heading text-lg font-semibold text-[var(--sumi)] underline-offset-4 hover:underline">
              {c.title}
            </a>
            <ul className="grid gap-1 text-sm text-muted-foreground">
              {c.facts.map((f) => <li key={f}>{f}</li>)}
            </ul>
            {c.kind === "privacy" ? (
              <a href={`${c.href}.md`} className={`${mono} underline underline-offset-4`}>{c.href}.md</a>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
}

export function CodexJumps() {
  return (
    <section aria-labelledby="jump-h" className="grid gap-4">
      <h2 id="jump-h" className={h2}>Jump to a reference entry</h2>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {codexJumps.map((j) => (
          <li key={j.href}>
            <a href={j.href} className="grid gap-1 border border-border bg-[var(--washi-card)] px-4 py-3 no-underline hover:border-[var(--sumi-muted)]">
              <span className="text-sm font-medium text-[var(--sumi)]">{j.label}</span>
              <span className={mono}>{j.href}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MachineStrip({ tokens }: { tokens: Readonly<Record<string, number>> }) {
  return (
    <section aria-labelledby="machine-h" data-surface="basalt" className="grid gap-3 border border-[var(--basalt-hair)] bg-[var(--basalt)] p-5">
      <h2 id="machine-h" className="font-heading text-base font-semibold text-[var(--basalt-ink)]">Machine index</h2>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {machineLinks.map((l) => (
          <li key={l} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 font-mono text-xs">
            <a href={l} className="truncate text-[var(--basalt-ink)] underline underline-offset-4">{l}</a>
            <span className="telemetry-num text-[var(--basalt-ink)]">{tokens[l] ? formatTokens(tokens[l]) : ""}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
