import type { DemoCountRow, DemoWindow } from "../domain/demo-fixture";
import { computeWindowStats } from "../domain/demo-observatory";

function ShareList({
  title,
  rows,
  monoLabel,
  barColor,
}: {
  title: string;
  rows: DemoCountRow[];
  monoLabel?: boolean;
  barColor: string;
}) {
  const maxVal = Math.max(1, ...rows.map((r) => r.n));
  return (
    <div className="min-w-0 rounded-xl border border-border bg-[var(--washi-card)] p-4">
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      <ul className="grid gap-2.5 text-sm">
        {rows.map((row) => (
          <li key={row.label} className="grid gap-1">
            <div className="flex min-w-0 items-baseline justify-between gap-2">
              <span className={`truncate text-xs ${monoLabel ? "font-mono" : "font-medium"}`}>{row.label}</span>
              <span className="telemetry-num shrink-0 font-mono text-xs font-semibold">{row.n}</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-border/60">
              <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.round((row.n / maxVal) * 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DemoOverviewTab({ win }: { win: DemoWindow }) {
  const stats = computeWindowStats(win);
  const maxPeople = Math.max(1, ...win.daily.map((d) => d.people));
  const medianPx = Math.round((stats.median / maxPeople) * 104);

  return (
    <div className="grid gap-5">
      <div className="rounded-xl border border-border bg-[var(--washi-card)] p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">Daily people ({win.since} to {win.until})</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-[var(--washi)] px-2 py-0.5 font-mono text-xs text-[var(--sumi)]">
              <span className="hanko-dot" aria-hidden="true" />
              Peak {stats.peakDay.slice(5)}: {stats.peakCount} (+{stats.peakDeltaPct}% vs median)
            </span>
          </div>
          <span className="font-mono text-xs text-muted-foreground">Median {stats.median}/day</span>
        </div>
        <div className="relative pt-5">
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[var(--band-claimed-ink)]/60"
            style={{ bottom: `${medianPx + 20}px` }}
            aria-hidden="true"
          />
          <div className="flex h-32 items-end gap-1.5 sm:gap-2">
            {win.daily.map((pt) => {
              const isPeak = pt.day === stats.peakDay;
              const barH = Math.max(6, Math.round((pt.people / maxPeople) * 104));
              return (
                <div key={pt.day} className="relative flex min-w-0 flex-1 flex-col items-center gap-1.5" title={`${pt.day}: ${pt.people} people`}>
                  {isPeak ? <span className="hanko-dot mb-0.5" aria-hidden="true" /> : null}
                  <div
                    className={`w-full rounded-t transition-colors ${isPeak ? "bg-[var(--band-human-ink)]" : "bg-[var(--sumi)]/80 hover:bg-[var(--band-human-ink)]"}`}
                    style={{ height: `${barH}px` }}
                  />
                  <span className="font-mono text-xs tracking-tighter text-muted-foreground sm:tracking-normal">{pt.day.slice(8)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ShareList title="Top pages" rows={win.topPages} monoLabel barColor="bg-[var(--band-human-ink)]" />
        <ShareList title="Sources and tags" rows={win.topSources} barColor="bg-[var(--band-verified-ink)]" />
      </div>
    </div>
  );
}
