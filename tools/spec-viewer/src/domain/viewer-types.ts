import type { DocKind, SpecDoc } from "./corpus.ts"
import type { AstNode } from "./ast.ts"

export type ViewerFilter = "all" | DocKind

export const MIN_WINDOW_SIZE = 1
export const MAX_WINDOW_SIZE = 7

export type ViewerState = {
  filter: ViewerFilter
  docIndex: number
  nodeIndex: number
  windowSize: number
  completedDocIds: string[]
  nodePositions: Record<string, number>
}

export type ViewerAction =
  | { type: "next-node" }
  | { type: "prev-node" }
  | { type: "more-nodes" }
  | { type: "fewer-nodes" }
  | { type: "next-doc" }
  | { type: "prev-doc" }
  | { type: "select-doc"; docId: string }
  | { type: "set-filter"; filter: ViewerFilter }
  | { type: "reset-progress" }

export type PersistedProgress = {
  activeDocId?: string
  windowSize?: number
  completedDocIds?: string[]
  nodePositions?: Record<string, number>
}

export type WindowSlice = {
  start: number
  end: number
  items: { index: number; node: AstNode; active: boolean }[]
}

export function filterDocs(docs: SpecDoc[], filter: ViewerFilter): SpecDoc[] {
  return filter === "all" ? docs : docs.filter((doc) => doc.docKind === filter)
}

export function clamp(n: number, min: number, max: number): number {
  if (max < min) return min
  return Math.max(min, Math.min(max, n))
}

export function createInitialState(
  docs: SpecDoc[],
  saved: PersistedProgress = {},
): ViewerState {
  const completedDocIds = Array.isArray(saved.completedDocIds)
    ? saved.completedDocIds.filter((id) => docs.some((d) => d.id === id))
    : []
  const nodePositions = saved.nodePositions ?? {}
  const idx = saved.activeDocId ? docs.findIndex((d) => d.id === saved.activeDocId) : 0
  const docIndex = idx >= 0 ? idx : 0
  const doc = docs[docIndex]
  const maxNode = doc ? Math.max(0, doc.nodes.length - 1) : 0
  const rawPos = doc ? (nodePositions[doc.id] ?? 0) : 0

  return {
    filter: "all",
    docIndex,
    nodeIndex: clamp(rawPos, 0, maxNode),
    windowSize: clamp(saved.windowSize ?? 1, MIN_WINDOW_SIZE, MAX_WINDOW_SIZE),
    completedDocIds,
    nodePositions,
  }
}

export function visibleWindow(nodes: AstNode[], nodeIndex: number, windowSize: number): WindowSlice {
  if (nodes.length === 0) return { start: 0, end: -1, items: [] }
  const count = clamp(windowSize, 1, nodes.length)
  const focus = clamp(nodeIndex, 0, nodes.length - 1)
  const start = clamp(focus - Math.floor((count - 1) / 2), 0, nodes.length - count)
  const items = []
  for (let i = start; i < start + count; i += 1) {
    items.push({ index: i, node: nodes[i], active: i === focus })
  }
  return { start, end: start + count - 1, items }
}
