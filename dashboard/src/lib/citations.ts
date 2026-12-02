export type CitationState =
  | "cited-converting"
  | "zero-click-absorption"
  | "training-only"
  | "claimed-only"
  | "confirmed-no-edge-read"
  | "quiet"

export const CITATION_STATES: readonly { id: CitationState; label: string }[] = [
  { id: "cited-converting", label: "Cited converting" },
  { id: "zero-click-absorption", label: "Zero-click absorption" },
  { id: "training-only", label: "Training only" },
  { id: "claimed-only", label: "Claimed only" },
  { id: "confirmed-no-edge-read", label: "Confirmed, no edge read" },
  { id: "quiet", label: "Quiet" },
]

export type RatioStatus =
  | { kind: "below_floor"; min_retrieval: number }
  | { kind: "computed"; confirmed_per_100_retrieval: number }

export type EngineCount = { engine: string; visits: number }

export type AttributionLedgerMeta = {
  ranges_vintage: string
  edge_proxy_active: boolean
  twin_paths_folded: number
  causal_lag_days: number
  claimed_quarantined: number
}

export type PageCitationRow = {
  canonical_path: string
  folded_twins: string[]
  verified_retrieval: number
  verified_training: number
  verified_unknown: number
  claimed_reads: number
  cited_confirmed: number
  cited_likely_max: number
  engines: EngineCount[]
  ratio: RatioStatus
  state: CitationState
}

export type CitationsReport = {
  from: string
  to: string
  days: number
  truncated: boolean
  note?: string
  meta?: AttributionLedgerMeta
  rows: PageCitationRow[]
}

export type CitationsFeed =
  | { state: "loaded"; data: CitationsReport }
  | { state: "unsupported"; note: string }
  | { state: "unavailable"; reason: string }

export const UNSUPPORTED_CITATIONS_NOTE =
  "Worker predates /api/v1/citations; redeploy Worker to enable per-page ledger."

const STATE_SET = new Set<string>(CITATION_STATES.map((s) => s.id))

const num = (v: unknown): number => {
  const n = typeof v === "number" ? v : Number(v)
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : 0
}

function rec(v: unknown, what: string): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error(`${what} is not an object`)
  return v as Record<string, unknown>
}

export function parseCitations(value: unknown): CitationsReport {
  const b = rec(value, "Citations")
  if (!Array.isArray(b.rows)) throw new Error("Citations has no rows list")
  const metaRaw = b.meta && typeof b.meta === "object" && !Array.isArray(b.meta) ? (b.meta as Record<string, unknown>) : null
  return {
    from: String(b.from ?? ""),
    to: String(b.to ?? ""),
    days: num(b.days) || 14,
    truncated: b.truncated === true,
    ...(typeof b.note === "string" && b.note ? { note: b.note } : {}),
    ...(metaRaw ? {
      meta: {
        ranges_vintage: String(metaRaw.ranges_vintage ?? ""),
        edge_proxy_active: metaRaw.edge_proxy_active === true,
        twin_paths_folded: num(metaRaw.twin_paths_folded),
        causal_lag_days: num(metaRaw.causal_lag_days) || 1,
        claimed_quarantined: num(metaRaw.claimed_quarantined),
      },
    } : {}),
    rows: b.rows.map((item, i) => {
      const r = rec(item, `Citation row ${i + 1}`)
      const ratioRaw = rec(r.ratio, `Citation row ${i + 1} ratio`)
      const state = String(r.state ?? "quiet")
      if (!STATE_SET.has(state)) throw new Error(`Unknown citation state: ${state}`)
      const ratio: RatioStatus =
        ratioRaw.kind === "computed"
          ? { kind: "computed", confirmed_per_100_retrieval: num(ratioRaw.confirmed_per_100_retrieval) }
          : { kind: "below_floor", min_retrieval: num(ratioRaw.min_retrieval) || 5 }
      const engines = Array.isArray(r.engines)
        ? r.engines.map((e) => {
            const er = rec(e, "Engine")
            return { engine: String(er.engine ?? ""), visits: num(er.visits) }
          })
        : []
      return {
        canonical_path: String(r.canonical_path ?? "/"),
        folded_twins: Array.isArray(r.folded_twins) ? r.folded_twins.map(String) : [],
        verified_retrieval: num(r.verified_retrieval),
        verified_training: num(r.verified_training),
        verified_unknown: num(r.verified_unknown),
        claimed_reads: num(r.claimed_reads),
        cited_confirmed: num(r.cited_confirmed),
        cited_likely_max: num(r.cited_likely_max),
        engines,
        ratio,
        state: state as CitationState,
      }
    }),
  }
}

export function filterCitationRows(rows: readonly PageCitationRow[], state: CitationState | "all"): PageCitationRow[] {
  return state === "all" ? [...rows] : rows.filter((r) => r.state === state)
}

export function formatRatio(ratio: RatioStatus): string {
  return ratio.kind === "below_floor"
    ? `<${ratio.min_retrieval} reads`
    : `${ratio.confirmed_per_100_retrieval}/100`
}

export function stateLabel(state: CitationState): string {
  return CITATION_STATES.find((s) => s.id === state)?.label ?? state
}
