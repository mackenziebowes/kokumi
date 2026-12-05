import { Button } from "@ui-sdk/react/button"
import { MAX_WINDOW_SIZE, MIN_WINDOW_SIZE } from "../domain/viewer-state.ts"

export function ControlDock({
  canPrevDoc,
  canNextDoc,
  canPrevNode,
  canNextNode,
  windowSize,
  onPrevDoc,
  onNextDoc,
  onPrevNode,
  onNextNode,
  onFewerNodes,
  onMoreNodes,
  onResetProgress,
}: {
  canPrevDoc: boolean
  canNextDoc: boolean
  canPrevNode: boolean
  canNextNode: boolean
  windowSize: number
  onPrevDoc: () => void
  onNextDoc: () => void
  onPrevNode: () => void
  onNextNode: () => void
  onFewerNodes: () => void
  onMoreNodes: () => void
  onResetProgress: () => void
}) {
  return (
    <footer className="dock">
      <div className="dock-buttons">
        <Button disabled={!canPrevDoc} focusableWhenDisabled onClick={onPrevDoc}>
          <span className="kbd" aria-hidden="true">[</span>
          Previous doc
        </Button>
        <Button disabled={!canPrevNode} focusableWhenDisabled onClick={onPrevNode}>
          <span className="kbd" aria-hidden="true">←</span>
          Previous node
        </Button>
        <Button
          disabled={windowSize <= MIN_WINDOW_SIZE}
          focusableWhenDisabled
          onClick={onFewerNodes}
        >
          <span className="kbd" aria-hidden="true">↓</span>
          Fewer nodes
        </Button>
        <span className="density-readout" aria-live="polite">
          {windowSize} {windowSize === 1 ? "node" : "nodes"}
        </span>
        <Button
          disabled={windowSize >= MAX_WINDOW_SIZE}
          focusableWhenDisabled
          onClick={onMoreNodes}
        >
          <span className="kbd" aria-hidden="true">↑</span>
          More nodes
        </Button>
        <Button disabled={!canNextNode} focusableWhenDisabled onClick={onNextNode}>
          Next node
          <span className="kbd" aria-hidden="true">→</span>
        </Button>
        <Button disabled={!canNextDoc} focusableWhenDisabled onClick={onNextDoc}>
          Next doc
          <span className="kbd" aria-hidden="true">]</span>
        </Button>
      </div>

      <Button onClick={onResetProgress}>Reset progress</Button>
    </footer>
  )
}
