import { ChartAreaInteractive } from "@/components/chart-area-interactive.tsx"
import type { LoadState } from "@/components/dashboard.tsx"
import { DashboardViews } from "@/components/dashboard-views.tsx"
import { HealthBanner } from "@/components/health-banner.tsx"
import { PostTable } from "@/components/post-table.tsx"
import { SectionCards } from "@/components/section-cards.tsx"
import { SiteHeader } from "@/components/site-header.tsx"
import { WhatMovedStrip } from "@/components/what-moved-strip.tsx"
import { Skeleton } from "@/components/ui/skeleton"
import type { Board, RangeDays } from "@/lib/aggregate.ts"
import type { DetailView } from "@/lib/views.ts"

const LOADING = (
  <div className="grid gap-4" aria-busy="true" aria-label="Loading the board">
    <Skeleton className="h-24" />
    <div className="dash-tiles">
      {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36" />)}
    </div>
    <Skeleton className="h-80" />
  </div>
)

export function DashboardShell({
  load,
  view,
  onDays,
  onView,
}: {
  load: LoadState
  view: DetailView
  onDays: (days: RangeDays) => void
  onView: (view: DetailView) => void
}) {
  const board: Board | null = load.state === "loading" ? null : load.board
  const refreshing = load.state === "ready" && load.refreshing
  const dim = refreshing ? "opacity-70" : ""

  return (
    <div data-surface="washi" className="dash-shell surface">
      <SiteHeader
        site={board?.site ?? ""}
        source={board?.source ?? null}
        refreshing={refreshing}
        view={view}
        onView={onView}
      />
      <main className="dash-main">
        {load.state === "failed" ? (
          <p className="border border-destructive px-4 py-3 text-sm text-destructive" role="alert">
            {load.error}
          </p>
        ) : null}
        {board ? (
          <>
            <HealthBanner board={board} />
            {board.notes.length > 0 ? (
              <ul className="grid gap-1 text-sm text-muted-foreground">
                {board.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            ) : null}
            <div className={dim}>
              <WhatMovedStrip board={board} />
            </div>
            <div className={dim}>
              <SectionCards board={board} />
            </div>
            <div className={dim}>
              <ChartAreaInteractive board={board} onDays={onDays} />
            </div>
            <div className={dim}>
              <PostTable posts={board.posts} median={board.medianPeople} timeZone={board.timeZone} />
            </div>
            <div className={dim}>
              <DashboardViews board={board} view={view} />
            </div>
          </>
        ) : load.state === "loading" ? (
          LOADING
        ) : null}
      </main>
    </div>
  )
}
