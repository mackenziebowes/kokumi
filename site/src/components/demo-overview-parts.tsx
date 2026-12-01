import type { DemoDayPoint } from "../domain/demo-fixture";
import type { DemoFilter, WindowTelemetryStats } from "../domain/demo-observatory";

export function OverviewDailyChart({
  since,
  until,
  daily,
  stats,
  filter,
  onSelectDay,
}: {
  since: string;
  until: string;
  daily: DemoDayPoint[];
  stats: WindowTelemetryStats;
  filter: DemoFilter;
  onSelectDay: (day: string) => void;
}) {
  const maxPeople = Math.max(1, ...daily.map((d) => d.people));
  const medianPx = Math.round((stats.median / maxPeople) * 104);

  return (
    <div className="grid min-w-0 gap-4 border border-border bg-[var(--washi-card)] p-4 sm:p-5">
      <div className="grid gap-2 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline">
        <div className="grid gap-1 sm:grid-cols-[auto_auto] sm:items-center sm:justify-start sm:gap-2.5">
          <span className="font-heading font-semibold text-[var(--sumi)]">Daily people ({since} to {until})</span>
          <span className="inline-grid w-fit grid-cols-[auto_auto] items-center gap-1.5 border border-border bg-[var(--washi)] px-2 py-0.5 font-mono text-xs text-[var(--sumi)]">
            <span className="hanko-dot" aria-hidden="true" />
            <span>Peak {stats.peakDay.slice(5)}: {stats.peakCount} (+{stats.peakDeltaPct}% vs median)</span>
          </span>
        </div>
        <span className="font-mono text-xs text-[var(--sumi-muted)]">Completed median {stats.median}/day</span>
      </div>

      <div className="relative pt-5">
        {filter.kind === "none" ? (
          <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[var(--band-claimed-ink)]/65" style={{ bottom: `${medianPx + 22}px` }} aria-hidden="true" />
        ) : null}
        <div className="grid h-36 items-end gap-1 sm:gap-2" style={{ gridTemplateColumns: `repeat(${daily.length}, minmax(0, 1fr))` }}>
          {daily.map((pt) => {
            const isPeak = filter.kind === "none" && pt.day === stats.peakDay;
            const isDip = filter.kind === "none" && pt.day === stats.lowDay;
            const isPartial = pt.day === stats.partialDay;
            const isSel = filter.kind === "day" && filter.day === pt.day;
            const barH = pt.people === 0 ? 2 : Math.max(6, Math.round((pt.people / maxPeople) * 104));
            const tone = isSel || isPeak
              ? "bg-[var(--band-human-ink)]"
              : isDip
                ? "bg-[var(--band-claimed-ink)]"
                : isPartial
                  ? "bg-[var(--sumi)]/40 border border-dashed border-[var(--sumi)]"
                  : "bg-[var(--sumi)]/85 hover:bg-[var(--band-human-ink)]";
            return (
              <button
                key={pt.day}
                type="button"
                aria-pressed={isSel}
                onClick={() => onSelectDay(pt.day)}
                title={`${pt.day}: ${pt.people} people${isPartial ? " (in-progress)" : ""}`}
                className="grid h-full min-w-0 content-end justify-items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-[var(--sumi)]"
              >
                {isPeak ? <span className="hanko-dot" aria-hidden="true" /> : null}
                <span className={`block w-full transition-colors ${tone}`} style={{ height: `${barH}px` }} />
                <span className={`font-mono text-xs tracking-tighter sm:tracking-normal ${isSel ? "font-bold text-[var(--sumi)]" : "text-[var(--sumi-muted)]"}`}>
                  {pt.day.slice(8)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
