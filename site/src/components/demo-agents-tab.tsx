import type { DemoAgentRow } from "../domain/demo-fixture";

function BandSection({ title, note, rows, verified }: { title: string; note: string; rows: DemoAgentRow[]; verified: boolean }) {
  const maxTotal = Math.max(1, ...rows.map((r) => r.total));
  const dot = verified ? "bg-[var(--band-verified-ink)]" : "bg-[var(--band-claimed-ink)]";
  const ink = verified ? "text-[var(--band-verified-ink)]" : "text-[var(--band-claimed-ink)]";

  return (
    <section className="grid min-w-0 gap-3 border border-border bg-[var(--washi-card)] p-4">
      <div className="grid gap-1 border-b border-border pb-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline">
        <div className="grid gap-0.5">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
            <span className={`size-2 rounded-full ${dot}`} aria-hidden="true" />
            <h3 className="font-heading text-base font-semibold text-[var(--sumi)]">{title}</h3>
          </div>
          <p className="text-xs text-[var(--sumi-muted)]">{note}</p>
        </div>
        <span className={`telemetry-num font-mono text-xs font-semibold ${ink}`}>
          {rows.reduce((sum, r) => sum + r.total, 0).toLocaleString()} hits
        </span>
      </div>

      <ul className="grid gap-2 md:hidden">
        {rows.map((a) => (
          <li key={`${a.operator}-${a.product}-${a.band}`} className="grid gap-1.5 border border-border bg-[var(--washi)] p-3 text-xs">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2">
              <span className="font-semibold text-[var(--sumi)]">{a.operator}</span>
              <span className="telemetry-num font-mono font-semibold text-[var(--sumi)]">{a.total.toLocaleString()}</span>
            </div>
            <div className="font-mono text-[var(--sumi-muted)]">{a.product}</div>
            <div className="grid grid-cols-2 gap-2 border-t border-border/60 pt-1.5 font-mono text-[var(--sumi-muted)]">
              <span>.html: <strong className="telemetry-num text-[var(--sumi)]">{a.pageHits}</strong></span>
              <span>.md / llms: <strong className="telemetry-num text-[var(--sumi)]">{a.twinHits + a.llmsHits}</strong></span>
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-border bg-[var(--washi)] font-mono text-xs text-[var(--sumi-muted)]">
            <tr>
              <th className="px-3 py-2 font-medium">Operator</th>
              <th className="px-3 py-2 font-medium">Product</th>
              <th className="px-3 py-2 text-right font-medium">.html</th>
              <th className="px-3 py-2 text-right font-medium">.md / llms.txt</th>
              <th className="px-3 py-2 text-right font-medium">14d Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={`${a.operator}-${a.product}-${a.band}`} className="border-t border-border/60">
                <td className="px-3 py-2.5 font-medium text-[var(--sumi)]">{a.operator}</td>
                <td className="px-3 py-2.5 font-mono text-xs text-[var(--sumi)]">{a.product}</td>
                <td className="telemetry-num px-3 py-2.5 text-right font-mono text-xs text-[var(--sumi-muted)]">{a.pageHits.toLocaleString()}</td>
                <td className="telemetry-num px-3 py-2.5 text-right font-mono text-xs text-[var(--sumi)]">{(a.twinHits + a.llmsHits).toLocaleString()}</td>
                <td className="px-3 py-2.5 text-right">
                  <div className="inline-grid grid-cols-[5rem_auto] items-center gap-2.5">
                    <span className="h-1.5 w-20 bg-border/60">
                      <span className={`block h-full ${dot}`} style={{ width: `${Math.round((a.total / maxTotal) * 100)}%` }} />
                    </span>
                    <span className="telemetry-num font-mono font-semibold text-[var(--sumi)]">{a.total.toLocaleString()}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function DemoAgentsTab({ agents }: { agents: DemoAgentRow[] }) {
  return (
    <div className="grid min-w-0 gap-4">
      <BandSection
        title="IP-Verified (Published Operator CIDR)"
        note="Matched against published operator IP ranges in memory; raw IP discarded."
        rows={agents.filter((a) => a.band === "verified")}
        verified
      />
      <BandSection
        title="Claimed (User-Agent String Only)"
        note="Self-reported User-Agent string without an IP range match; quarantined from verified totals."
        rows={agents.filter((a) => a.band === "claimed")}
        verified={false}
      />
    </div>
  );
}
