import { createAgent, registerTools } from "@ui-sdk/react/agent"
import { useEffect, useMemo, useReducer } from "react"
import { loadFeatureCorpus } from "./adapters/notes-corpus.ts"
import { readProgress, writeProgress } from "./adapters/storage.ts"
import { ControlDock } from "./components/control-dock.tsx"
import { HudBar } from "./components/hud-bar.tsx"
import { NodeCard } from "./components/node-card.tsx"
import type { SpecDoc } from "./domain/corpus.ts"
import {
  createInitialState,
  filterDocs,
  reduceViewer,
  visibleWindow,
} from "./domain/viewer-state.ts"

function isWidgetOwnedKeyTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  return Boolean(
    target.closest(
      '[role="listbox"], [role="radiogroup"], [data-slot="select-content"], [data-slot="segmented-control"], input, textarea, select',
    ),
  )
}

export function App({ docs: injectedDocs }: { docs?: SpecDoc[] }) {
  const allDocs = useMemo(() => injectedDocs ?? loadFeatureCorpus(), [injectedDocs])

  const [state, dispatch] = useReducer(
    (prev: ReturnType<typeof createInitialState>, action: Parameters<typeof reduceViewer>[1]) =>
      reduceViewer(prev, action, allDocs),
    undefined,
    () => createInitialState(allDocs, injectedDocs ? {} : readProgress()),
  )

  const docs = useMemo(() => filterDocs(allDocs, state.filter), [allDocs, state.filter])
  const safeDocIdx = Math.min(state.docIndex, Math.max(0, docs.length - 1))
  const activeDoc = docs[safeDocIdx]

  useEffect(() => {
    if (injectedDocs || !activeDoc) return
    writeProgress({
      activeDocId: activeDoc.id,
      windowSize: state.windowSize,
      completedDocIds: state.completedDocIds,
      nodePositions: state.nodePositions,
    })
  }, [activeDoc, injectedDocs, state.completedDocIds, state.nodePositions, state.windowSize])

  useEffect(() => {
    const agent = createAgent()
    return registerTools(agent, { allow: (step) => !step.confirm })
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (isWidgetOwnedKeyTarget(event.target)) return

      if (event.key === "ArrowRight" || event.key === "l") {
        event.preventDefault()
        dispatch({ type: "next-node" })
      } else if (event.key === "ArrowLeft" || event.key === "h") {
        event.preventDefault()
        dispatch({ type: "prev-node" })
      } else if (event.key === "ArrowUp" || event.key === "k") {
        event.preventDefault()
        dispatch({ type: "more-nodes" })
      } else if (event.key === "ArrowDown" || event.key === "j") {
        event.preventDefault()
        dispatch({ type: "fewer-nodes" })
      } else if (event.key === "]") {
        event.preventDefault()
        dispatch({ type: "next-doc" })
      } else if (event.key === "[") {
        event.preventDefault()
        dispatch({ type: "prev-doc" })
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  if (!activeDoc) {
    return (
      <main className="app-shell">
        <p className="node-body">No feature specification docs found.</p>
      </main>
    )
  }

  const nodeIdx = Math.min(state.nodeIndex, Math.max(0, activeDoc.nodes.length - 1))
  const slice = visibleWindow(activeDoc.nodes, nodeIdx, state.windowSize)
  const atVeryStart = safeDocIdx === 0 && nodeIdx === 0
  const atVeryEnd =
    safeDocIdx >= docs.length - 1 && nodeIdx >= Math.max(0, activeDoc.nodes.length - 1)

  return (
    <div className="app-shell">
      <HudBar
        docs={docs}
        activeDoc={activeDoc}
        docIndex={safeDocIdx}
        nodeIndex={nodeIdx}
        completedDocIds={state.completedDocIds}
        filter={state.filter}
        onSelectDoc={(docId) => dispatch({ type: "select-doc", docId })}
        onFilterChange={(filter) => dispatch({ type: "set-filter", filter })}
      />

      <main className="stage" aria-label={activeDoc.title}>
        {slice.items.map((item) => (
          <NodeCard key={item.node.id} node={item.node} active={item.active} />
        ))}
      </main>

      <ControlDock
        canPrevDoc={safeDocIdx > 0}
        canNextDoc={safeDocIdx + 1 < docs.length}
        canPrevNode={!atVeryStart}
        canNextNode={!atVeryEnd}
        windowSize={state.windowSize}
        onPrevDoc={() => dispatch({ type: "prev-doc" })}
        onNextDoc={() => dispatch({ type: "next-doc" })}
        onPrevNode={() => dispatch({ type: "prev-node" })}
        onNextNode={() => dispatch({ type: "next-node" })}
        onFewerNodes={() => dispatch({ type: "fewer-nodes" })}
        onMoreNodes={() => dispatch({ type: "more-nodes" })}
        onResetProgress={() => dispatch({ type: "reset-progress" })}
      />
    </div>
  )
}
