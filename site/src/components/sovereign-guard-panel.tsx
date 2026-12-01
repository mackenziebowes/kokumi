import { GUARD_LOADS, guardScenario, reduceGuard, type GuardLoad, type SovereignQuota } from "../domain/sovereign-limits";

export interface RequestStep {
  title: string;
  body: string;
}

export function SovereignGuardPanel({
  steps,
  quota,
  load,
  onSelect,
}: {
  steps: readonly RequestStep[];
  quota: SovereignQuota;
  load: GuardLoad;
  onSelect: (next: GuardLoad) => void;
}) {
  const sc = guardScenario(load, quota);
  const statusColor =
    load === "quiet" ? "var(--band-verified)" : load === "spike" ? "var(--band-claimed)" : "oklch(0.68 0.165 28)";

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      onSelect(reduceGuard(load, { type: "step", dir: 1 }));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      onSelect(reduceGuard(load, { type: "step", dir: -1 }));
    }
  }

  return (
    <div className="min-w-0 grid gap-4">
      <div className="rounded-md border border-[var(--basalt-hair)] bg-[var(--basalt-elevated)]/75 p-4">
        <div className="mb-3 font-mono text-xs uppercase tracking-[0.1em] text-[var(--basalt-muted)]">
          4-stage architecture in your account
        </div>
        <ol className="grid gap-2.5 sm:grid-cols-2">
          {steps.map((step, i) => (
            <li key={step.title} className="rounded border border-[var(--basalt-hair)] bg-black/25 p-3">
              <div className="font-mono text-xs font-medium text-[var(--basalt-ink)]">
                0{i + 1} · {step.title}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--basalt-muted)]">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className="overflow-hidden rounded-md border border-[var(--basalt-hair)] bg-[var(--basalt-elevated)]/75">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--basalt-hair)] bg-black/30 px-4 py-3">
          <div
            className="inline-flex flex-wrap rounded border border-[var(--basalt-hair)] bg-black/45 p-0.5"
            role="tablist"
            aria-label="Free-tier load simulation"
            onKeyDown={onKeyDown}
          >
            {GUARD_LOADS.map((id) => {
              const active = load === id;
              return (
                <button
                  key={id}
                  id={`guard-tab-${id}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelect(id)}
                  className={`rounded-sm px-2.5 py-1 font-mono text-xs ${
                    active
                      ? "bg-[var(--basalt-ink)] font-medium text-[var(--basalt)]"
                      : "text-[var(--basalt-muted)] hover:text-[var(--basalt-ink)]"
                  }`}
                >
                  {guardScenario(id, quota).tabLabel}
                </button>
              );
            })}
          </div>
          <span className="font-mono text-xs" style={{ color: statusColor }}>
            {sc.status}
          </span>
        </div>

        <div className="grid gap-3 p-4" role="tabpanel" aria-labelledby={`guard-tab-${load}`}>
          <div className="telemetry-num grid gap-2 font-mono text-xs">
            {[
              { label: "Worker req / day", used: sc.reqPerDay, limit: quota.reqLimit, pct: sc.reqPct },
              { label: "D1 writes / day", used: sc.writesPerDay, limit: quota.writeLimit, pct: sc.writePct },
            ].map((row) => (
              <div key={row.label} className="rounded border border-[var(--basalt-hair)] bg-black/25 p-2.5">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--basalt-muted)]">{row.label}</span>
                  <span className="text-[var(--basalt-ink)]">
                    {row.used.toLocaleString()} / {row.limit.toLocaleString()} ({row.pct}%)
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full" style={{ width: `${row.pct}%`, background: statusColor }} />
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--basalt-hair)] pt-2.5 font-mono text-xs">
            <span className="text-[var(--basalt-muted)]">Verified {quota.verifiedAt} · {quota.storageMb} MB D1</span>
            <span className="telemetry-num font-medium text-[var(--band-verified)]">Cloudflare bill: {sc.bill}</span>
          </div>
          <p className="text-xs leading-relaxed text-[var(--basalt-muted)]">{sc.behavior}</p>
        </div>
      </div>
    </div>
  );
}
