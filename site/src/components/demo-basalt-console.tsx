import type { DemoWindowDays } from "../domain/demo-observatory";

export interface DemoKpi {
  label: string;
  val: number;
  dot: string;
  accent: string;
}

export function DemoBasaltConsole({
  windowDays,
  kpis,
  onWindowChange,
  heroCue = {},
  proofCue = {},
}: {
  windowDays: DemoWindowDays;
  kpis: DemoKpi[];
  onWindowChange: (days: DemoWindowDays) => void;
  heroCue?: Record<string, string>;
  proofCue?: Record<string, string>;
}) {
  return (
    <div className="surface-basalt relative min-w-0 overflow-hidden rounded-2xl border border-[var(--basalt-hair)] p-5 text-[var(--basalt-ink)] shadow-lg sm:p-6">
      <div className="material-grain-basalt" aria-hidden="true" />
      <div className="relative z-10 grid gap-5">
        <div {...heroCue} className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--basalt-hair)] pb-4 text-sm">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="hanko-dot shrink-0" aria-hidden="true" />
            <span className="font-medium">
              Live fixture from{" "}
              <code className="rounded bg-[oklch(0.24_0.014_255)] px-1.5 py-0.5 font-mono text-xs text-[var(--band-verified)]">
                mackenziebowes.com
              </code>
            </span>
            <span className="font-mono text-xs text-[var(--basalt-muted)]">no read token in browser</span>
          </div>
          <div className="inline-flex rounded-lg border border-[var(--basalt-hair)] bg-[oklch(0.14_0.009_258)] p-0.5" role="group" aria-label="Window days">
            {([7, 14] as const).map((days) => (
              <button
                key={days}
                type="button"
                aria-pressed={windowDays === days}
                onClick={() => onWindowChange(days)}
                className={`rounded-md px-3 py-1 font-mono text-xs font-medium transition-colors ${
                  windowDays === days
                    ? "bg-[var(--washi)] text-[var(--sumi)]"
                    : "text-[var(--basalt-muted)] hover:text-[var(--basalt-ink)]"
                }`}
              >
                {days}d
              </button>
            ))}
          </div>
        </div>

        <div {...proofCue} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="rounded-xl border border-[var(--basalt-hair)] bg-[oklch(0.19_0.012_256/85%)] p-3.5">
              <div className="flex items-center gap-2 font-mono text-xs text-[var(--basalt-muted)]">
                <span className={`size-2 shrink-0 rounded-full ${kpi.dot}`} aria-hidden="true" />
                <span className="truncate">{kpi.label}</span>
              </div>
              <div className={`telemetry-num mt-1.5 font-[var(--font-heading)] text-2xl font-semibold ${kpi.accent}`}>
                {kpi.val.toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
