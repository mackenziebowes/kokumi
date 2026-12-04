import type { AgentRow, Counts, PageRow, SourceRow } from "./aggregate.ts"

function num(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

function isAgent(audience: string): boolean {
  return audience.includes("agent")
}

function add(map: Map<string, number>, key: string, n: number) {
  if (!key) return
  map.set(key, (map.get(key) ?? 0) + n)
}

function merge(peopleMap: Map<string, number>, edgeMap: Map<string, number>): SourceRow[] {
  const names = new Set([...peopleMap.keys(), ...edgeMap.keys()])
  return [...names]
    .map((name) => ({
      name,
      people: peopleMap.get(name) ?? 0,
      edge: edgeMap.get(name) ?? 0,
    }))
    .sort((a, b) => b.people - a.people || b.edge - a.edge || a.name.localeCompare(b.name))
}

export function breakdown(counts: Counts): {
  agents: { verified: number; claimed: number; total: number }
  pages: PageRow[]
  referrers: SourceRow[]
  tags: SourceRow[]
  agentProducts: AgentRow[]
} {
  const agents = { verified: 0, claimed: 0, total: 0 }
  const peopleByPath = new Map<string, number>()
  const agentsByPath = new Map<string, number>()
  const browserByPath = new Map<string, number>()
  const otherByPath = new Map<string, number>()
  const twinByPath = new Map<string, number>()
  const peopleByHost = new Map<string, number>()
  const edgeByHost = new Map<string, number>()
  const peopleByTag = new Map<string, number>()
  const edgeByTag = new Map<string, number>()
  const agentMap = new Map<string, AgentRow>()

  for (const row of counts.beacon) {
    const n = num(row.n)
    add(peopleByPath, row.path, n)
    add(peopleByHost, row.referrer_host, n)
    add(peopleByTag, row.ref, n)
  }
  for (const row of counts.edge) {
    const n = num(row.n)
    const audience = row.audience ?? ""
    const bucket = audience === "verified-agent" ? "verified" : audience === "claimed-agent" ? "claimed" : null
    if (bucket) agents[bucket] += n
    if (isAgent(audience)) {
      agents.total += n
      const status: AgentRow["status"] = audience === "claimed-agent" ? "claimed" : "verified"
      const operator = row.operator || "Unknown"
      const product = row.product || "Unknown"
      const key = `${status}\u0000${operator}\u0000${product}`
      const current = agentMap.get(key) ?? { operator, product, status, n: 0 }
      current.n += n
      agentMap.set(key, current)
    }
    if (row.kind === "twin" || row.path.endsWith(".md")) {
      const page = row.path.endsWith(".md") ? row.path.slice(0, -3) : row.path
      add(twinByPath, page, n)
    } else if (row.kind === "page") {
      if (isAgent(audience)) add(agentsByPath, row.path, n)
      else if (audience === "unconfirmed-browser") add(browserByPath, row.path, n)
      else add(otherByPath, row.path, n)
    }
    add(edgeByHost, row.referrer_host, n)
    add(edgeByTag, row.ref, n)
  }

  const paths = new Set<string>([
    ...peopleByPath.keys(),
    ...agentsByPath.keys(),
    ...browserByPath.keys(),
    ...otherByPath.keys(),
  ])
  const pages = [...paths]
    .map((path) => ({
      path,
      people: peopleByPath.get(path) ?? 0,
      agents: agentsByPath.get(path) ?? 0,
      browser: browserByPath.get(path) ?? 0,
      unrecognised: otherByPath.get(path) ?? 0,
      twin: twinByPath.get(path) ?? 0,
    }))
    .sort((a, b) => b.people - a.people || b.agents - a.agents || a.path.localeCompare(b.path))

  return {
    agents,
    pages,
    referrers: merge(peopleByHost, edgeByHost),
    tags: merge(peopleByTag, edgeByTag),
    agentProducts: [...agentMap.values()].sort((a, b) => b.n - a.n || a.operator.localeCompare(b.operator)),
  }
}
