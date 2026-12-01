import { DETAIL_VIEWS, type DetailView } from "@/lib/views.ts"

export function SiteHeader({
  site,
  source,
  refreshing,
  view,
  onView,
}: {
  site: string
  source: "fixture" | "live" | null
  refreshing: boolean
  view: DetailView
  onView: (view: DetailView) => void
}) {
  return (
    <header data-surface="basalt" className="dash-header surface">
      <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3">
        <span className="inline-grid grid-cols-[auto_auto] items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <line x1="8" y1="1.5" x2="8" y2="14.5" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.2" />
            <circle cx="8" cy="8" r="2.6" fill="var(--band-moved)" />
          </svg>
          <h1 className="text-base font-semibold">Kokumi</h1>
        </span>
        <span className="truncate font-mono text-xs text-[var(--surface-muted)]">{site}</span>
      </div>
      <nav aria-label="Views" className="dash-nav">
        {DETAIL_VIEWS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="dash-nav-item"
            aria-current={item.id === view ? "true" : undefined}
            onClick={() => onView(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <div className="col-start-2 row-start-1 inline-grid grid-flow-col items-center gap-2 justify-self-end font-mono text-xs md:col-start-3">
        {refreshing ? <span className="text-[var(--surface-muted)]">Updating</span> : null}
        {source ? (
          <span className="inline-grid grid-cols-[auto_auto] items-center gap-1.5 border border-[var(--surface-hair)] px-2 py-0.5">
            <span
              className={`size-1.5 rounded-full ${source === "live" ? "bg-[var(--band-verified)]" : "bg-[var(--band-claimed)]"}`}
              aria-hidden="true"
            />
            {source === "fixture" ? "Fixture" : "Live"}
          </span>
        ) : null}
      </div>
    </header>
  )
}
