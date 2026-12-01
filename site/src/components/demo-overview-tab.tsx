import type { DemoCountRow, DemoSnapshot } from "../domain/demo-fixture";
import {
  computeWindowStats,
  filterDemoWindow,
  type DemoBoardEvent,
  type DemoFilter,
  type DemoNoiseMode,
  type DemoWindowDays,
} from "../domain/demo-observatory";
import { OverviewDailyChart } from "./demo-overview-parts";

function ShareList({
  title,
  rows,
  mono,
  barColor,
  activeLabel,
  onSelect,
}: {
  title: string;
  rows: DemoCountRow[];
  mono?: boolean;
  barColor: string;
  activeLabel: string | null;
  onSelect: (label: string) => void;
}) {
  const maxVal = Math.max(1, ...rows.map((r) => r.n));
  return (
    <div className="grid min-w-0 content-start gap-3 border border-border bg-[var(--washi-card)] p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2">
        <h3 className="font-heading text-sm font-semibold text-[var(--sumi)]">{title}</h3>
        <span className="font-mono text-xs text-[var(--sumi-muted)]">Click to filter</span>
      </div>
      <div className="grid gap-1 text-sm">
        {rows.map((row) => {
          const on = activeLabel === row.label;
          const cls = on ? "border-[var(--sumi)] bg-[var(--washi)]" : "border-transparent hover:border-border hover:bg-[var(--washi)]";
          return (
            <button key={row.label} type="button" aria-pressed={on} onClick={() => onSelect(row.label)} className={`grid w-full gap-1 border p-2 text-left transition-colors ${cls}`}>
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2">
                <span className={`truncate text-xs ${mono ? "font-mono" : "font-medium"} text-[var(--sumi)]`}>{row.label}</span>
                <span className="telemetry-num font-mono text-xs font-semibold text-[var(--sumi)]">{row.n}</span>
              </div>
              <div className="h-1.5 w-full bg-border/60">
                <div className={`h-full ${barColor}`} style={{ width: `${Math.round((row.n / maxVal) * 100)}%` }} />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DemoOverviewTab({
  snapshot,
  windowDays,
  filter,
  noiseMode,
  dispatch,
}: {
  snapshot: DemoSnapshot;
  windowDays: DemoWindowDays;
  filter: DemoFilter;
  noiseMode: DemoNoiseMode;
  dispatch: (event: DemoBoardEvent) => void;
}) {
  const win = snapshot.windows[windowDays];
  const stats = computeWindowStats(win);
  const view = filterDemoWindow(win, filter);
  const naiveNoise = snapshot.unconfirmedBrowsers14d + snapshot.claimedAgents14d;
  const fLabel = filter.kind === "day" ? `Day: ${filter.day}` : filter.kind === "path" ? `Page: ${filter.path}` : filter.kind === "source" ? `Source: ${filter.source}` : "";
  const btn = "border border-border bg-[var(--washi)] px-3 py-1 font-mono text-xs font-medium text-[var(--sumi)] hover:bg-muted";

  return (
    <div className="grid min-w-0 gap-4">
      {noiseMode === "naive" ? (
        <div className="grid gap-2 border border-[var(--band-claimed-ink)] bg-[var(--washi-card)] p-3.5 text-xs sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="grid gap-0.5">
            <span className="font-mono font-semibold text-[var(--band-claimed-ink)]">Naive Server Logs overlay active</span>
            <span className="text-[var(--sumi-muted)]">Adds {naiveNoise.toLocaleString()} unconfirmed/claimed hits onto {win.peopleTotal.toLocaleString()} verified people.</span>
          </div>
          <button type="button" onClick={() => dispatch({ type: "setNoiseMode", mode: "quarantined" })} className={btn}>Kokumi Truth</button>
        </div>
      ) : null}

      {filter.kind !== "none" ? (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border border-[var(--sumi)] bg-[var(--washi-card)] px-3.5 py-2.5 text-xs">
          <div className="min-w-0 truncate font-mono text-[var(--sumi)]">Filter: <strong>{fLabel}</strong> ({view.peopleTotal.toLocaleString()} people)</div>
          <button type="button" onClick={() => dispatch({ type: "clearFilter" })} className={btn}>Reset filter</button>
        </div>
      ) : null}

      <OverviewDailyChart since={win.since} until={win.until} daily={view.daily} stats={stats} filter={filter} onSelectDay={(day) => dispatch({ type: "selectDay", day })} />

      <div className="grid gap-4 md:grid-cols-2">
        <ShareList title="Top pages" rows={view.topPages} mono barColor="bg-[var(--band-human-ink)]" activeLabel={filter.kind === "path" ? filter.path : null} onSelect={(path) => dispatch({ type: "selectPath", path })} />
        <ShareList title="Sources and tags" rows={view.topSources} barColor="bg-[var(--band-verified-ink)]" activeLabel={filter.kind === "source" ? filter.source : null} onSelect={(source) => dispatch({ type: "selectSource", source })} />
      </div>
    </div>
  );
}
