export interface KeyFact {
  readonly label: string;
  readonly value: string;
}

/**
 * Shared CSS Grid key-facts `<dl>` strip rendered in Washi cards with tabular Sora values.
 */
export function KeyFactsStrip({ facts }: { facts?: readonly KeyFact[] }) {
  if (!facts?.length) return null;
  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {facts.map((fact) => (
        <div key={fact.label} className="grid gap-1 border border-border bg-[var(--washi-card)] p-3.5">
          <dt className="font-mono text-xs text-[var(--sumi-muted)]">{fact.label}</dt>
          <dd className="telemetry-num font-heading text-base font-semibold text-[var(--sumi)]">{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
