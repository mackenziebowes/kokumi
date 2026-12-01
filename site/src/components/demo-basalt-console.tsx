import type { DemoSnapshot } from "../domain/demo-fixture";
import { computeWindowStats, type DemoNoiseMode, type DemoWindowDays } from "../domain/demo-observatory";
import { BasaltKpiCard, BasaltQuarantineStrip } from "./demo-basalt-parts";

export function DemoBasaltConsole({
  snapshot,
  windowDays,
  noiseMode,
  onWindowChange,
  onNoiseModeChange,
  heroCue = {},
  proofCue = {},
}: {
  snapshot: DemoSnapshot;
  windowDays: DemoWindowDays;
  noiseMode: DemoNoiseMode;
  onWindowChange: (days: DemoWindowDays) => void;
  onNoiseModeChange: (mode: DemoNoiseMode) => void;
  heroCue?: Record<string, string>;
  proofCue?: Record<string, string>;
}) {
  const win = snapshot.windows[windowDays];
  const stats = computeWindowStats(win);
  const naiveNoise = snapshot.unconfirmedBrowsers14d + snapshot.claimedAgents14d;
  const naiveTotal = win.peopleTotal + naiveNoise;
  const inflation = win.peopleTotal > 0 ? Math.round((naiveTotal / win.peopleTotal) * 10) / 10 : 10;
  const isNaive = noiseMode === "naive";
  const seg = (on: boolean) =>
    `px-3 py-1 font-mono text-xs font-medium whitespace-nowrap transition-colors ${on ? "bg-[var(--washi)] text-[var(--sumi)]" : "text-[var(--basalt-muted)] hover:text-[var(--basalt-ink)]"}`;

  return (
    <section data-surface="basalt" className="surface-basalt relative min-w-0 border border-[var(--basalt-hair)] p-5 text-[var(--basalt-ink)] sm:p-6">
      <div className="material-grain-basalt" aria-hidden="true" />
      <div className="relative z-10 grid gap-5">
        <div {...heroCue} className="grid gap-3 border-b border-[var(--basalt-hair)] pb-4 text-sm lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:items-center">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5">
            <span className="hanko-dot" aria-hidden="true" />
            <div className="min-w-0">
              <span className="font-medium text-[var(--basalt-ink)]">
                Fixture: <code className="border border-[var(--basalt-hair)] bg-[var(--basalt-elevated)] px-1.5 py-0.5 font-mono text-xs text-[var(--band-verified)]">mackenziebowes.com</code>
              </span>
              <span className="ml-2 font-mono text-xs text-[var(--basalt-muted)]">no read token in browser</span>
            </div>
          </div>
          <div className="grid grid-cols-2 border border-[var(--basalt-hair)] bg-[oklch(0.14_0.009_258)] p-0.5" role="group" aria-label="Noise model">
            {(
              [
                { id: "quarantined", label: "Kokumi Truth" },
                { id: "naive", label: "Naive Server Logs" },
              ] as const
            ).map((opt) => (
              <button key={opt.id} type="button" aria-pressed={noiseMode === opt.id} onClick={() => onNoiseModeChange(opt.id)} className={seg(noiseMode === opt.id)}>
                {opt.label}
              </button>
            ))}
          </div>
          <div className="grid w-fit grid-cols-2 border border-[var(--basalt-hair)] bg-[oklch(0.14_0.009_258)] p-0.5" role="group" aria-label="Window days">
            {([7, 14] as const).map((days) => (
              <button key={days} type="button" aria-pressed={windowDays === days} onClick={() => onWindowChange(days)} className={seg(windowDays === days)}>
                {days}d
              </button>
            ))}
          </div>
        </div>

        <div {...proofCue} className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <BasaltKpiCard
            label={isNaive ? `Naive log total (${windowDays}d)` : `People (${windowDays}d beacon)`}
            value={isNaive ? naiveTotal : win.peopleTotal}
            sub={isNaive ? `Verified: ${win.peopleTotal.toLocaleString()} + ${naiveNoise.toLocaleString()} noise` : `Verified beacons (${win.since} to ${win.until})`}
            dotClass={`size-2 rounded-full ${isNaive ? "bg-[var(--band-claimed)]" : "bg-[var(--band-human)]"}`}
            valueClass={isNaive ? "text-[var(--band-claimed)]" : "text-[var(--band-human)]"}
            badge={isNaive ? `~${inflation}x inflation` : undefined}
          />
          <BasaltKpiCard
            label={`Completed peak (${stats.peakDay.slice(5)})`}
            value={stats.peakCount}
            sub={`+${stats.peakDeltaPct}% vs ${stats.median}/d median (${stats.partialDay.slice(5)} partial excluded)`}
            dotClass="hanko-dot"
            valueClass="text-[var(--basalt-ink)]"
          />
          <BasaltKpiCard
            label="IP-Verified AI (14d)"
            value={snapshot.verifiedAgents14d}
            sub="Matched against published operator CIDR lists"
            dotClass="size-2 rounded-full bg-[var(--band-verified)]"
            valueClass="text-[var(--band-verified)]"
          />
        </div>

        <BasaltQuarantineStrip unconfirmed={snapshot.unconfirmedBrowsers14d} claimed={snapshot.claimedAgents14d} />
      </div>
    </section>
  );
}
