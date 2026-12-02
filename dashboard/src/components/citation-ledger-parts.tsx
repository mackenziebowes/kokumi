import { formatRatio, stateLabel, type CitationState, type PageCitationRow } from "@/lib/citations.ts"
import { formatNumber } from "@/lib/format.ts"

const BADGE_STYLE: Record<CitationState, string> = {
  "cited-converting": "border-[var(--band-verified-ink)] text-[var(--band-verified-ink)]",
  "zero-click-absorption": "border-[var(--band-moved)] text-[var(--band-moved)]",
  "training-only": "border-[var(--band-human-ink)] text-[var(--band-human-ink)]",
  "claimed-only": "border-[var(--band-claimed-ink)] text-[var(--band-claimed-ink)]",
  "confirmed-no-edge-read": "border-[var(--border)] text-foreground",
  quiet: "border-[var(--border)] text-muted-foreground",
}

export function StateBadge({ state }: { state: CitationState }) {
  return (
    <span className={`inline-block whitespace-nowrap border px-1.5 py-0.5 font-mono text-xs uppercase tracking-wider ${BADGE_STYLE[state]}`}>
      {stateLabel(state)}
    </span>
  )
}

export function PageCell({ row }: { row: PageCitationRow }) {
  const twins = row.folded_twins
  return (
    <div className="grid gap-0.5 min-w-0">
      <span className="truncate font-mono text-xs font-medium text-foreground" title={row.canonical_path}>
        {row.canonical_path}
      </span>
      {twins.length > 0 && (
        <span className="truncate font-mono text-xs text-muted-foreground" title={twins.join(", ")}>
          +{twins.length} .md ({twins.join(", ")})
        </span>
      )}
    </div>
  )
}

export function EnginesHint({ row }: { row: PageCitationRow }) {
  if (!row.engines.length) return null
  return (
    <span className="truncate font-mono text-xs text-muted-foreground">
      {row.engines.map((e) => `${e.engine} ${formatNumber(e.visits)}`).join(", ")}
    </span>
  )
}

export function CitationMobileCard({ row }: { row: PageCitationRow }) {
  return (
    <article className="grid gap-2 border border-[var(--border)] bg-[var(--card)] p-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <PageCell row={row} />
        <StateBadge state={row.state} />
      </div>
      <EnginesHint row={row} />
      <dl className="grid grid-cols-3 gap-px border border-[var(--border)] bg-[var(--border)]">
        {[
          ["Retrieval", formatNumber(row.verified_retrieval)],
          ["Training", formatNumber(row.verified_training)],
          ["Confirmed", formatNumber(row.cited_confirmed)],
          ["Likely max", formatNumber(row.cited_likely_max)],
          ["Ratio", formatRatio(row.ratio)],
          ["Claimed (quar.)", formatNumber(row.claimed_reads)],
        ].map(([label, value]) => (
          <div key={label} className="grid gap-0.5 bg-[var(--card)] px-2 py-1.5">
            <dt className="dash-label">{label}</dt>
            <dd className="font-mono text-xs tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}
