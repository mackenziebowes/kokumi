import { filterLabel, type BoardFilter } from "@/lib/board-filter.ts"

export function FilterBar({ filter, note, onReset }: { filter: BoardFilter; note: string | null; onReset: () => void }) {
  if (filter.kind === "none") return null
  return (
    <div role="status" aria-label="Active filter" className="grid gap-2 border-l-2 border-[var(--vermilion)] bg-[var(--card)] px-3 py-2">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <span className="truncate font-mono text-sm">{filterLabel(filter)}</span>
        <button type="button" onClick={onReset} className="border px-2.5 py-1 text-sm hover:bg-muted">
          Reset filter
        </button>
      </div>
      {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
    </div>
  )
}
