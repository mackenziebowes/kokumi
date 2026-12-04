import type { EdgeRow } from "./counts.ts"

// Verified (IP on the operator's published CIDR list) and Claimed (user-agent string only)
// are kept as separate ledgers. They are never summed into one chart.
export type AgentStatus = "verified" | "claimed"

export type ContentKind = "page" | "twin" | "llms.txt"

export type KindSums = { page: number; twin: number; llms: number; other: number; total: number }

export type CrawlerRow = { operator: string; product: string; kinds: KindSums }

export type Ledger = { kinds: KindSums; crawlers: CrawlerRow[] }

// Traffic the classifier would not call an agent. Shown apart, as diagnostics.
export type Quarantine = { unconfirmedBrowser: KindSums; unrecognised: KindSums }

export type AgentLedger = { verified: Ledger; claimed: Ledger; quarantine: Quarantine }

export function emptyKinds(): KindSums {
  return { page: 0, twin: 0, llms: 0, other: 0, total: 0 }
}

function num(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

// `kind` is the collector's own label. A `.md` path counts as a twin even if an old row says page.
export function kindOf(row: Pick<EdgeRow, "kind" | "path">): keyof Omit<KindSums, "total"> {
  if (row.kind === "llms.txt" || row.path === "/llms.txt") return "llms"
  if (row.kind === "twin" || row.path.endsWith(".md")) return "twin"
  if (row.kind === "page") return "page"
  return "other"
}

function addKind(sums: KindSums, row: EdgeRow, n: number) {
  sums[kindOf(row)] += n
  sums.total += n
}

const AUDIENCE_STATUS: Record<string, AgentStatus> = { "verified-agent": "verified", "claimed-agent": "claimed" }

function statusOf(audience: string): AgentStatus | null {
  return AUDIENCE_STATUS[audience] ?? null
}

export function agentLedger(edge: readonly EdgeRow[]): AgentLedger {
  const ledgers: Record<AgentStatus, { kinds: KindSums; byCrawler: Map<string, CrawlerRow> }> = {
    verified: { kinds: emptyKinds(), byCrawler: new Map() },
    claimed: { kinds: emptyKinds(), byCrawler: new Map() },
  }
  const quarantine: Quarantine = { unconfirmedBrowser: emptyKinds(), unrecognised: emptyKinds() }

  for (const row of edge) {
    const n = num(row.n)
    const audience = row.audience ?? ""
    const status = statusOf(audience)
    if (status) {
      const ledger = ledgers[status]
      addKind(ledger.kinds, row, n)
      const operator = row.operator || "Unknown"
      const product = row.product || "Unknown"
      const key = `${operator}\u0000${product}`
      const crawler = ledger.byCrawler.get(key) ?? { operator, product, kinds: emptyKinds() }
      addKind(crawler.kinds, row, n)
      ledger.byCrawler.set(key, crawler)
    } else if (audience === "unconfirmed-browser") {
      addKind(quarantine.unconfirmedBrowser, row, n)
    } else if (audience === "unrecognised") {
      addKind(quarantine.unrecognised, row, n)
    }
  }

  const finish = (status: AgentStatus): Ledger => ({
    kinds: ledgers[status].kinds,
    crawlers: [...ledgers[status].byCrawler.values()].sort(
      (a, b) => b.kinds.total - a.kinds.total || a.operator.localeCompare(b.operator) || a.product.localeCompare(b.product),
    ),
  })
  return { verified: finish("verified"), claimed: finish("claimed"), quarantine }
}
