import type { KindSums, Ledger, Quarantine } from "@/lib/agent-ledger.ts"
import { formatNumber } from "@/lib/format.ts"

const KIND_CELLS: { key: "page" | "twin" | "llms"; label: string }[] = [
  { key: "page", label: "HTML page" },
  { key: "twin", label: ".md twin" },
  { key: "llms", label: "/llms.txt" },
]

export function KindSplit({ kinds }: { kinds: KindSums }) {
  return (
    <dl className="grid grid-cols-3 gap-px border border-[var(--border)] bg-[var(--border)]">
      {KIND_CELLS.map((cell) => (
        <div key={cell.key} className="grid gap-0.5 bg-[var(--card)] px-3 py-2">
          <dt className="dash-label">{cell.label}</dt>
          <dd className="font-mono text-sm tabular-nums">{formatNumber(kinds[cell.key])}</dd>
        </div>
      ))}
    </dl>
  )
}

export function LedgerSection({
  id,
  title,
  rule,
  tone,
  ledger,
}: {
  id: string
  title: string
  rule: string
  tone: "verified" | "claimed"
  ledger: Ledger
}) {
  const ink = tone === "verified" ? "var(--band-verified-ink)" : "var(--band-claimed-ink)"
  const top = ledger.crawlers[0]?.kinds.total ?? 0
  return (
    <section aria-labelledby={id} className="dash-panel grid content-start gap-3 p-4" style={{ borderTop: `3px solid ${ink}` }}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
        <h3 id={id} className="text-sm font-semibold">
          {title}
        </h3>
        <span className="dash-tile-value text-2xl" style={{ color: ink }}>
          {formatNumber(ledger.kinds.total)}
        </span>
      </div>
      <p className="text-sm text-muted-foreground">{rule}</p>
      <KindSplit kinds={ledger.kinds} />
      {ledger.crawlers.length ? (
        <ol className="grid gap-2" aria-label={`${title} crawlers`}>
          {ledger.crawlers.map((row) => (
            <li key={`${row.operator}-${row.product}`} className="grid gap-1">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
                <span className="truncate">
                  {row.product} <span className="text-muted-foreground">{row.operator}</span>
                </span>
                <span className="font-mono tabular-nums">{formatNumber(row.kinds.total)}</span>
              </div>
              <span aria-hidden="true" className="block h-1 bg-[var(--muted)]">
                <span className="block h-full" style={{ width: `${top ? (row.kinds.total / top) * 100 : 0}%`, background: ink }} />
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">None in this response.</p>
      )}
    </section>
  )
}

export function QuarantineBox({ quarantine }: { quarantine: Quarantine }) {
  const rows = [
    { label: "Unconfirmed browser", hint: "Browser user agent, no beacon proof. People are counted by the beacon instead.", kinds: quarantine.unconfirmedBrowser },
    { label: "Unrecognised", hint: "No user agent the classifier knows, and no listed IP.", kinds: quarantine.unrecognised },
  ]
  return (
    <section aria-labelledby="quarantine-heading" className="grid gap-3 border border-dashed border-[var(--border)] p-4">
      <div className="grid gap-1">
        <h3 id="quarantine-heading" className="text-sm font-semibold">
          Quarantine: not counted as agents
        </h3>
        <p className="text-sm text-muted-foreground">
          Diagnostics only. These requests stay out of both ledgers above.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className="grid content-start gap-2">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
              <span className="text-sm font-medium">{row.label}</span>
              <span className="font-mono text-sm tabular-nums">{formatNumber(row.kinds.total)}</span>
            </div>
            <p className="text-xs text-muted-foreground">{row.hint}</p>
            <KindSplit kinds={row.kinds} />
          </div>
        ))}
      </div>
    </section>
  )
}
