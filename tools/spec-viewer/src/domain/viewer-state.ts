import type { SpecDoc } from "./corpus.ts"
import {
  clamp,
  filterDocs,
  MAX_WINDOW_SIZE,
  MIN_WINDOW_SIZE,
  type ViewerAction,
  type ViewerState,
} from "./viewer-types.ts"

export {
  createInitialState,
  filterDocs,
  MAX_WINDOW_SIZE,
  MIN_WINDOW_SIZE,
  visibleWindow,
  type PersistedProgress,
  type ViewerAction,
  type ViewerFilter,
  type ViewerState,
  type WindowSlice,
} from "./viewer-types.ts"

function addCompleted(ids: string[], docId: string): string[] {
  return ids.includes(docId) ? ids : [...ids, docId]
}

export function reduceViewer(
  state: ViewerState,
  action: ViewerAction,
  allDocs: SpecDoc[],
): ViewerState {
  const docs = filterDocs(allDocs, state.filter)
  if (docs.length === 0) return state
  const docIdx = clamp(state.docIndex, 0, docs.length - 1)
  const doc = docs[docIdx]
  const lastNode = Math.max(0, doc.nodes.length - 1)
  const currentNode = clamp(state.nodeIndex, 0, lastNode)

  switch (action.type) {
    case "more-nodes":
      return { ...state, windowSize: clamp(state.windowSize + 1, MIN_WINDOW_SIZE, MAX_WINDOW_SIZE) }
    case "fewer-nodes":
      return { ...state, windowSize: clamp(state.windowSize - 1, MIN_WINDOW_SIZE, MAX_WINDOW_SIZE) }
    case "next-node": {
      if (currentNode < lastNode) {
        const nextNode = currentNode + 1
        return { ...state, nodeIndex: nextNode, nodePositions: { ...state.nodePositions, [doc.id]: nextNode } }
      }
      const completedDocIds = addCompleted(state.completedDocIds, doc.id)
      if (docIdx + 1 < docs.length) {
        const nextDoc = docs[docIdx + 1]
        return {
          ...state,
          docIndex: docIdx + 1,
          nodeIndex: 0,
          completedDocIds,
          nodePositions: { ...state.nodePositions, [doc.id]: lastNode, [nextDoc.id]: 0 },
        }
      }
      return { ...state, nodeIndex: lastNode, completedDocIds }
    }
    case "prev-node": {
      if (currentNode > 0) {
        const prevNode = currentNode - 1
        return { ...state, nodeIndex: prevNode, nodePositions: { ...state.nodePositions, [doc.id]: prevNode } }
      }
      if (docIdx > 0) {
        const prevDoc = docs[docIdx - 1]
        const prevLast = Math.max(0, prevDoc.nodes.length - 1)
        return {
          ...state,
          docIndex: docIdx - 1,
          nodeIndex: prevLast,
          nodePositions: { ...state.nodePositions, [prevDoc.id]: prevLast },
        }
      }
      return { ...state, nodeIndex: 0 }
    }
    case "next-doc":
    case "prev-doc": {
      const nextIdx = action.type === "next-doc" ? docIdx + 1 : docIdx - 1
      if (nextIdx < 0 || nextIdx >= docs.length) return state
      const target = docs[nextIdx]
      const pos = clamp(state.nodePositions[target.id] ?? 0, 0, Math.max(0, target.nodes.length - 1))
      return { ...state, docIndex: nextIdx, nodeIndex: pos }
    }
    case "select-doc": {
      const found = docs.findIndex((d) => d.id === action.docId)
      if (found < 0) return state
      const target = docs[found]
      const pos = clamp(state.nodePositions[target.id] ?? 0, 0, Math.max(0, target.nodes.length - 1))
      return { ...state, docIndex: found, nodeIndex: pos }
    }
    case "set-filter": {
      const nextDocs = filterDocs(allDocs, action.filter)
      if (nextDocs.length === 0) return { ...state, filter: action.filter, docIndex: 0, nodeIndex: 0 }
      const keepIdx = nextDocs.findIndex((d) => d.id === doc.id)
      const nextIdx = keepIdx >= 0 ? keepIdx : 0
      const target = nextDocs[nextIdx]
      const pos = clamp(state.nodePositions[target.id] ?? 0, 0, Math.max(0, target.nodes.length - 1))
      return { ...state, filter: action.filter, docIndex: nextIdx, nodeIndex: pos }
    }
    case "reset-progress":
      return { ...state, docIndex: 0, nodeIndex: 0, completedDocIds: [], nodePositions: {} }
    default:
      throw new Error(`Unhandled viewer action: ${JSON.stringify(action)}`)
  }
}
