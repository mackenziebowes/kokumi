import type { WindowTelemetryStats } from "../domain/demo-observatory";

const HEALTH_ALARMS = [
  { code: "Exit 0", name: "ok", detail: "Beacon volume and classifier canary within baseline; quota healthy" },
  { code: "Exit 3", name: "health_alert", detail: "Triggered on beacon dip (e.g. 2026-11-25: 22 hits) or canary drift" },
  { code: "Exit 5", name: "limit", detail: "Cloudflare free-tier D1 or Workers quota threshold reached" },
] as const;

export function DemoHealthPanel({ stats }: { stats: WindowTelemetryStats }) {
  return (
    <section className="grid min-w-0 gap-4 border border-border bg-[var(--washi-card)] p-4">
      <div className="grid gap-1 border-b border-border pb-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline">
        <div className="grid gap-0.5">
          <h3 className="font-heading text-base font-semibold text-[var(--sumi)]">kokumi health --site main</h3>
          <p className="text-xs text-[var(--sumi-muted)]">
            Flags silent script failures, beacon drops, and free-tier quota edges with explicit exit codes.
          </p>
        </div>
        <span className="border border-[var(--band-claimed-ink)] bg-[var(--washi)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--band-claimed-ink)]">
          Exit 3 health_alert on {stats.lowDay}
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="grid gap-1 border border-border bg-[var(--washi)] p-3 text-xs">
          <span className="font-mono text-[var(--sumi-muted)]">Beacon dip detected [LIVE]</span>
          <span className="telemetry-num font-heading text-lg font-semibold text-[var(--band-claimed-ink)]">
            {stats.lowDay}: {stats.lowCount} hits
          </span>
          <span className="text-[var(--sumi-muted)]">
            Dropped sharply below the {stats.median}/day completed median; surfaces via Exit 3.
          </span>
        </div>
        <div className="grid gap-1 border border-border bg-[var(--washi)] p-3 text-xs">
          <span className="font-mono text-[var(--sumi-muted)]">Partial trailing UTC day [LIVE]</span>
          <span className="telemetry-num font-heading text-lg font-semibold text-[var(--sumi)]">
            {stats.partialDay}: {stats.partialCount} hits
          </span>
          <span className="text-[var(--sumi-muted)]">
            Excluded from baseline median and completed-day peak math until UTC midnight closes.
          </span>
        </div>
        <div className="grid gap-1 border border-border bg-[var(--washi)] p-3 text-xs">
          <span className="font-mono text-[var(--sumi-muted)]">Fixture scope boundary [GAP]</span>
          <span className="font-heading text-lg font-semibold text-[var(--sumi)]">No live D1 token in browser</span>
          <span className="text-[var(--sumi-muted)]">
            Demo runs on static 14d snapshot; live canary and D1 quota counters require CLI auth.
          </span>
        </div>
      </div>

      <div className="grid gap-2 md:grid-cols-3">
        {HEALTH_ALARMS.map((a) => (
          <div key={a.code} className="grid gap-1 border border-border/80 bg-[var(--washi)] p-2.5 text-xs">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-2 font-mono">
              <strong className="text-[var(--sumi)]">{a.code}</strong>
              <span className="text-[var(--sumi-muted)]">{a.name}</span>
            </div>
            <span className="text-[var(--sumi-muted)]">{a.detail}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
