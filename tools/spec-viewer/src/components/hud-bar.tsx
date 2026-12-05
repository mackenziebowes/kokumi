import {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@ui-sdk/react/progress"
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select"
import type { SpecDoc } from "../domain/corpus.ts"
import type { ViewerFilter } from "../domain/viewer-state.ts"

export function HudBar({
  docs,
  activeDoc,
  docIndex,
  nodeIndex,
  completedDocIds,
  filter,
  onSelectDoc,
  onFilterChange,
}: {
  docs: SpecDoc[]
  activeDoc: SpecDoc
  docIndex: number
  nodeIndex: number
  completedDocIds: string[]
  filter: ViewerFilter
  onSelectDoc: (docId: string) => void
  onFilterChange: (filter: ViewerFilter) => void
}) {
  const docTotal = Math.max(1, activeDoc.nodes.length)
  const corpusTotal = Math.max(1, docs.length)
  const completedCount = docs.filter((d) => completedDocIds.includes(d.id)).length
  const selectItems = docs.map((d) => ({
    value: d.id,
    label: `${d.title} (${d.docKind.toUpperCase()})${completedDocIds.includes(d.id) ? " ✓" : ""}`,
  }))

  return (
    <header className="hud">
      <div className="hud-selectors">
        <div className="select-field">
          <Select
            items={selectItems}
            value={activeDoc.id}
            onValueChange={(next) => {
              if (typeof next === "string") onSelectDoc(next)
            }}
          >
            <SelectLabel>Document</SelectLabel>
            <SelectTrigger>
              <SelectValue />
              <span aria-hidden="true">▾</span>
            </SelectTrigger>
            <SelectContent>
              {selectItems.map((item) => (
                <SelectItem key={item.value} value={item.value} label={item.label}>
                  <span>{item.label}</span>
                  <SelectItemIndicator>●</SelectItemIndicator>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="select-field">
          <SegmentedControl
            aria-label="Document filter"
            value={filter}
            onValueChange={(next) => {
              if (next === "all" || next === "jbtd" || next === "ladders") {
                onFilterChange(next)
              }
            }}
          >
            <SegmentedControlIndicator />
            <SegmentedControlItem value="all">All</SegmentedControlItem>
            <SegmentedControlItem value="jbtd">JTBD</SegmentedControlItem>
            <SegmentedControlItem value="ladders">Ladders</SegmentedControlItem>
          </SegmentedControl>
        </div>
      </div>

      <div className="hud-meters">
        <Progress
          value={nodeIndex + 1}
          min={1}
          max={docTotal}
          getValueLabel={() => `Node ${nodeIndex + 1} of ${docTotal}`}
        >
          <ProgressLabel>Node progress</ProgressLabel>
          <ProgressValue>{`${nodeIndex + 1} / ${docTotal}`}</ProgressValue>
          <ProgressTrack>
            <ProgressIndicator />
          </ProgressTrack>
        </Progress>

        <Progress
          value={docIndex + 1}
          min={1}
          max={corpusTotal}
          getValueLabel={() => `Document ${docIndex + 1} of ${corpusTotal}, ${completedCount} completed`}
        >
          <ProgressLabel>Corpus progress</ProgressLabel>
          <ProgressValue>{`${docIndex + 1} / ${corpusTotal} (${completedCount} done)`}</ProgressValue>
          <ProgressTrack>
            <ProgressIndicator />
          </ProgressTrack>
        </Progress>
      </div>
    </header>
  )
}
