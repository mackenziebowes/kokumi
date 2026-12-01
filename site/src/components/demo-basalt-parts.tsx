export function BasaltKpiCard({
  label,
  value,
  sub,
  dotClass,
  valueClass,
  badge,
}: {
  label: string;
  value: number;
  sub: string;
  dotClass: string;
  valueClass: string;
  badge?: string;
}) {
  return (
    <div className="grid gap-1.5 border border-[var(--basalt-hair)] bg-[var(--basalt-elevated)] p-4">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 font-mono text-xs text-[var(--basalt-muted)]">
        <span className={dotClass} aria-hidden="true" />
        <span className="truncate">{label}</span>
        {badge ? (
          <span className="border border-[var(--band-claimed)] px-1.5 py-0.5 font-mono text-xs text-[var(--band-claimed)]">
            {badge}
          </span>
        ) : null}
      </div>
      <div className={`telemetry-num font-heading text-2xl font-semibold ${valueClass}`}>
        {value.toLocaleString()}
      </div>
      <div className="font-mono text-xs text-[var(--basalt-muted)]">{sub}</div>
    </div>
  );
}

export function BasaltQuarantineStrip({
  unconfirmed,
  claimed,
}: {
  unconfirmed: number;
  claimed: number;
}) {
  return (
    <div className="grid gap-3 border border-[var(--basalt-hair)] bg-[oklch(0.14_0.009_258)] p-3.5 text-xs lg:grid-cols-[minmax(0,1.4fr)_auto_auto] lg:items-center">
      <div className="grid gap-0.5">
        <span className="font-mono font-semibold text-[var(--band-claimed)]">
          Quarantined edge noise (excluded from primary totals)
        </span>
        <span className="text-[var(--basalt-muted)]">
          Requests without a beacon session or published operator IP range stay isolated so bots cannot inflate reader counts.
        </span>
      </div>
      <div className="grid grid-cols-[auto_auto] items-baseline gap-2 border border-[var(--basalt-hair)] bg-[var(--basalt-elevated)] px-3 py-1.5 font-mono">
        <span className="text-[var(--basalt-muted)]">Unconfirmed browsers (14d)</span>
        <span className="telemetry-num font-semibold text-[var(--basalt-ink)]">{unconfirmed.toLocaleString()}</span>
      </div>
      <div className="grid grid-cols-[auto_auto] items-baseline gap-2 border border-[var(--basalt-hair)] bg-[var(--basalt-elevated)] px-3 py-1.5 font-mono">
        <span className="text-[var(--basalt-muted)]">Claimed AI (UA only)</span>
        <span className="telemetry-num font-semibold text-[var(--band-claimed)]">{claimed.toLocaleString()}</span>
      </div>
    </div>
  );
}
