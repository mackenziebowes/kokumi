import { privacyRows } from "../content/privacy-rows";

const INVARIANTS = [
  { label: "RAW_IP_OPT_IN", val: "false", status: "[LIVE]", note: "Raw IPs omitted by default; checked in memory only" },
  { label: "Cookies set", val: "0", status: "[LIVE]", note: "Zero browser cookies or persistent device tokens" },
  { label: "Daily visitor key", val: "24-hex UTC SHA-256", status: "[LIVE]", note: "Rotates every UTC midnight; cannot link across days" },
  { label: "geo_hits table", val: "Unlinked daily totals", status: "[LIVE]", note: "No path, timestamp, IP, or foreign key to views" },
] as const;

export function DemoPrivacyPanel() {
  return (
    <section className="grid min-w-0 gap-4 border border-border bg-[var(--washi-card)] p-4">
      <div className="grid gap-1 border-b border-border pb-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline">
        <div className="grid gap-0.5">
          <h3 className="font-heading text-base font-semibold text-[var(--sumi)]">kokumi privacy --table</h3>
          <p className="text-xs text-[var(--sumi-muted)]">
            Generated directly from Worker runtime privacy config in src/privacy.rs.
          </p>
        </div>
        <span className="font-mono text-xs text-[var(--band-verified-ink)]">[LIVE] RAW_IP_OPT_IN=false</span>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {INVARIANTS.map((inv) => (
          <div key={inv.label} className="grid gap-1 border border-border bg-[var(--washi)] p-3 text-xs">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2 font-mono">
              <span className="text-[var(--sumi-muted)]">{inv.label}</span>
              <span className="text-[var(--band-verified-ink)]">{inv.status}</span>
            </div>
            <div className="font-heading text-sm font-semibold text-[var(--sumi)]">{inv.val}</div>
            <div className="text-[var(--sumi-muted)]">{inv.note}</div>
          </div>
        ))}
      </div>

      <ul className="grid gap-2 md:hidden">
        {privacyRows.map((row) => (
          <li key={row.name} className="grid gap-1.5 border border-border bg-[var(--washi)] p-3 text-xs">
            <div className="font-heading text-sm font-semibold text-[var(--sumi)]">{row.name}</div>
            <div><strong className="font-mono text-[var(--sumi)]">Keeps:</strong> {row.keeps}</div>
            <div className="text-[var(--sumi-muted)]"><strong className="font-mono text-[var(--sumi)]">Omits:</strong> {row.omits}</div>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-border bg-[var(--washi)] font-mono text-[var(--sumi-muted)]">
            <tr>
              <th className="px-3 py-2 font-medium">Table / Record</th>
              <th className="px-3 py-2 font-medium">Keeps</th>
              <th className="px-3 py-2 font-medium">Omits</th>
            </tr>
          </thead>
          <tbody>
            {privacyRows.map((row) => (
              <tr key={row.name} className="border-t border-border/60 align-top">
                <th scope="row" className="px-3 py-2.5 font-medium whitespace-nowrap text-[var(--sumi)]">{row.name}</th>
                <td className="px-3 py-2.5 text-[var(--sumi)]">{row.keeps}</td>
                <td className="px-3 py-2.5 text-[var(--sumi-muted)]">{row.omits}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
