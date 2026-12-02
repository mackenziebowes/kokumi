import { useState } from "react"

import { CitationRows } from "@/components/citation-ledger-table.tsx"
import { CopyProofButton } from "@/components/copy-proof-button.tsx"
import type { Board } from "@/lib/aggregate.ts"
import { CITATION_STATES, filterCitationRows, type CitationState, type CitationsReport } from "@/lib/citations.ts"
import { formatCitationsMarkdown } from "@/lib/citations-export.ts"
import { formatNumber } from "@/lib/format.ts"
import { proofJson } from "@/lib/proof-export.ts"

function LoadedLedger({ report, board }: { report: CitationsReport; board: Board }) {
  const [filter, setFilter] = useState<CitationState | "all">("all")
  const rows = filterCitationRows(report.rows, filter)
  const btn = (active: boolean) =>
    `border px-2 py-1 font-mono text-xs ${active ? "border-foreground bg-foreground text-background" : "border-[var(--border)] bg-[var(--card)] text-muted-foreground"}`

  return (
    <div className="grid gap-3">
      <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div className="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-flow-col lg:auto-cols-max" role="group" aria-label="Filter by citation state">
          <button type="button" onClick={() => setFilter("all")} aria-pressed={filter === "all"} className={btn(filter === "all")}>
            All ({report.rows.length})
          </button>
          {CITATION_STATES.map((s) => (
            <button key={s.id} type="button" onClick={() => setFilter(s.id)} aria-pressed={filter === s.id} className={btn(filter === s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        <div className="grid grid-flow-col justify-end gap-2">
          <CopyProofButton format="Markdown" what="per-page citations proof" text={() => formatCitationsMarkdown(report, board)} />
          <CopyProofButton format="JSON" what="per-page citations proof" text={() => proofJson({ site: board.site, source: board.source, ...report })} />
        </div>
      </div>

      {report.note && <p className="border border-[var(--band-claimed-ink)] px-3 py-2 text-xs text-foreground">{report.note}</p>}
      {report.meta && (
        <p className="font-mono text-xs text-muted-foreground tabular-nums">
          Ranges {report.meta.ranges_vintage}, {formatNumber(report.meta.twin_paths_folded)} .md twins folded, {formatNumber(report.meta.claimed_quarantined)} claimed quarantined ({report.meta.causal_lag_days}d causal lag).
        </p>
      )}
      <CitationRows rows={rows} />
    </div>
  )
}

export function CitationLedger({ board }: { board: Board }) {
  const feed = board.citations
  return (
    <section aria-labelledby="citations-ledger-heading" className="dash-panel grid gap-3 p-4">
      <div className="grid gap-1">
        <h3 id="citations-ledger-heading" className="text-sm font-semibold">Per-Page Read vs. Cited</h3>
        <p className="text-sm text-muted-foreground">
          Verified retrieval and training reads stay separate from confirmed AI referrals and quarantined claimed agents.
        </p>
      </div>
      {feed.state === "loaded" ? (
        <LoadedLedger report={feed.data} board={board} />
      ) : feed.state === "unsupported" ? (
        <p className="border border-dashed border-[var(--border)] p-3 text-sm text-muted-foreground">{feed.note}</p>
      ) : (
        <p className="border border-dashed border-[var(--border)] p-3 text-sm text-muted-foreground">Citations ledger unavailable: {feed.reason}</p>
      )}
    </section>
  )
}
