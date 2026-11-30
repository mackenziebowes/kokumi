import { useEffect, useState, type CSSProperties } from "react"

import { AppSidebar } from "@/components/app-sidebar.tsx"
import { ChartAreaInteractive } from "@/components/chart-area-interactive.tsx"
import { DataTable, type DetailView } from "@/components/data-table.tsx"
import { PostTable } from "@/components/post-table.tsx"
import { SectionCards } from "@/components/section-cards.tsx"
import { SiteHeader } from "@/components/site-header.tsx"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import type { Board, RangeDays } from "@/lib/aggregate.ts"

type LoadState = {
  board: Board | null
  error: string | null
  refreshing: boolean
}

export function Dashboard() {
  const [days, setDays] = useState<RangeDays>(14)
  const [view, setView] = useState<DetailView>("pages")
  const [state, setState] = useState<LoadState>({ board: null, error: null, refreshing: true })

  useEffect(() => {
    const controller = new AbortController()
    void fetch(`/api/board?days=${days}`, { signal: controller.signal })
      .then(async (response) => {
        const body = (await response.json()) as Board | { error?: string }
        if (!response.ok) {
          const message = "error" in body && body.error ? body.error : `Board request failed (${response.status})`
          throw new Error(message)
        }
        setState({ board: body as Board, error: null, refreshing: false })
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return
        const message = error instanceof Error ? error.message : "Board request failed"
        setState((current) => ({ ...current, error: message, refreshing: false }))
      })
    return () => controller.abort()
  }, [days])

  const board = state.board

  function onDays(next: RangeDays) {
    setDays(next)
    setState((current) => ({ ...current, refreshing: true, error: null }))
  }

  function onSelect(id: string) {
    if (id === "overview") {
      document.getElementById("overview")?.scrollIntoView({ behavior: "smooth", block: "start" })
      return
    }
    if (id === "pages" || id === "sources" || id === "agents") {
      setView(id)
      document.getElementById("detail")?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 56)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as CSSProperties
      }
    >
      <AppSidebar variant="inset" site={board?.site ?? "mackenziebowes.com"} active={view} onSelect={onSelect} />
      <SidebarInset>
        <SiteHeader site={board?.site ?? "mackenziebowes.com"} source={board?.source ?? null} refreshing={state.refreshing && board !== null} />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              {state.error ? (
                <p className="px-4 text-sm text-destructive lg:px-6" role="alert">
                  {state.error}
                </p>
              ) : null}
              {board ? (
                <>
                  {board.notes.length > 0 ? (
                    <ul className="flex flex-col gap-1 px-4 text-sm text-muted-foreground lg:px-6">
                      {board.notes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  ) : null}
                  <div className={state.refreshing ? "opacity-70" : undefined}>
                    <SectionCards board={board} />
                  </div>
                  <div className={`px-4 lg:px-6 ${state.refreshing ? "opacity-70" : ""}`}>
                    <ChartAreaInteractive board={board} onDays={onDays} />
                  </div>
                  <div className={`px-4 lg:px-6 ${state.refreshing ? "opacity-70" : ""}`}>
                    <PostTable posts={board.posts} median={board.medianPeople} />
                  </div>
                  <DataTable board={board} view={view} onView={setView} />
                </>
              ) : (
                <Loading />
              )}
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}

function Loading() {
  return (
    <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @4xl/main:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <Skeleton key={index} className="h-36 rounded-xl" />
      ))}
      <Skeleton className="h-80 rounded-xl @xl/main:col-span-2 @4xl/main:col-span-4" />
    </div>
  )
}
