import { CitationMobileCard, EnginesHint, PageCell, StateBadge } from "@/components/citation-ledger-parts.tsx"
import { formatRatio, type PageCitationRow } from "@/lib/citations.ts"
import { formatNumber } from "@/lib/format.ts"

const COLS =
  "grid-cols-[minmax(12rem,1fr)_5.5rem_5.5rem_5.5rem_5.5rem_5.5rem_13.5rem_5rem]"

export function CitationRows({ rows }: { rows: PageCitationRow[] }) {
  if (rows.length === 0) {
    return <p className="border border-dashed border-[var(--border)] p-4 text-sm text-muted-foreground">No pages match this state filter.</p>
  }
  return (
    <>
      <div className="hidden md:grid border border-[var(--border)] bg-[var(--card)] overflow-x-auto">
        <div className={`grid ${COLS} gap-3 border-b border-[var(--border)] px-3 py-2 dash-label`}>
          <span>Page</span>
          <span className="text-right">Retrieval</span>
          <span className="text-right">Training</span>
          <span className="text-right">Confirmed</span>
          <span className="text-right">Likely max</span>
          <span className="text-right">Ratio</span>
          <span>State</span>
          <span className="text-right text-[var(--band-claimed-ink)]">Claimed</span>
        </div>
        {rows.map((row) => (
          <div key={row.canonical_path} className={`grid ${COLS} items-center gap-3 border-b border-[var(--border)] last:border-b-0 px-3 py-2.5 text-sm`}>
            <div className="grid gap-0.5 min-w-0">
              <PageCell row={row} />
              <EnginesHint row={row} />
            </div>
            <span className="text-right font-mono tabular-nums">{formatNumber(row.verified_retrieval)}</span>
            <span className="text-right font-mono tabular-nums">{formatNumber(row.verified_training)}</span>
            <span className="text-right font-mono tabular-nums">{formatNumber(row.cited_confirmed)}</span>
            <span className="text-right font-mono tabular-nums">{formatNumber(row.cited_likely_max)}</span>
            <span className="text-right font-mono tabular-nums">{formatRatio(row.ratio)}</span>
            <div><StateBadge state={row.state} /></div>
            <span className="text-right font-mono tabular-nums text-[var(--band-claimed-ink)]">{formatNumber(row.claimed_reads)}</span>
          </div>
        ))}
      </div>
      <div className="grid gap-2 md:hidden">
        {rows.map((row) => <CitationMobileCard key={row.canonical_path} row={row} />)}
      </div>
    </>
  )
}
