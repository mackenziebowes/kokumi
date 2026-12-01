import { useEffect, useState, type CSSProperties } from "react"

import { AppSidebar } from "@/components/app-sidebar.tsx"
import { ChartAreaInteractive } from "@/components/chart-area-interactive.tsx"
import { DataTable, type DetailView } from "@/components/data-table.tsx"
import { PostTable } from "@/components/post-table.tsx"
import { SectionCards } from "@/components/section-cards.tsx"
import { SiteHeader } from "@/components/site-header.tsx"
import { WhatMovedStrip } from "@/components/what-moved-strip.tsx"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import type { Board, RangeDays } from "@/lib/aggregate.ts"

type LoadState = {
  board: Board | null
  error: string | null
  refreshing: boolean
}

const VIEWS = ["pages", "sources", "agents"] as const
function initialView(): DetailView {
  if (typeof window === "undefined") return "pages"
  const v = new URLSearchParams(window.location.search).get("view") as DetailView | null
  return v && VIEWS.includes(v) ? v : "pages"
}

const LOADING = (
  <div className="grid grid-cols-1 gap-4 px-4 lg:px-6 @xl/main:grid-cols-2 @4xl/main:grid-cols-4">
    {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-36 rounded-xl" />)}
    <Skeleton className="h-80 rounded-xl @xl/main:col-span-2 @4xl/main:col-span-4" />
  </div>
)

export function Dashboard() {
  const [days, setDays] = useState<RangeDays>(14)
  const [view, setView] = useState<DetailView>(initialView)
  const [state, setState] = useState<LoadState>({ board: null, error: null, refreshing: true })

  useEffect(() => {
    const ac = new AbortController()
    void fetch(`/api/board?days=${days}`, { signal: ac.signal })
      .then(async (res) => {
        const body = (await res.json()) as Board | { error?: string }
        if (!res.ok) throw new Error("error" in body && body.error ? body.error : `Board request failed (${res.status})`)
        setState({ board: body as Board, error: null, refreshing: false })
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return
        setState((cur) => ({ ...cur, error: err instanceof Error ? err.message : "Board request failed", refreshing: false }))
      })
    return () => ac.abort()
  }, [days])

  const board = state.board
  const dim = state.refreshing ? "opacity-70" : ""

  function onDays(next: RangeDays) {
    setDays(next)
    setState((cur) => ({ ...cur, refreshing: true, error: null }))
  }

  function onSelect(id: string) {
    if (id === "overview") document.getElementById("overview")?.scrollIntoView({ behavior: "smooth" })
    else if (VIEWS.includes(id as DetailView)) {
      setView(id as DetailView)
      document.getElementById("detail")?.scrollIntoView({ behavior: "smooth" })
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
      <SidebarInset className="min-w-0">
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
                  <div className={dim}>
                    <WhatMovedStrip board={board} />
                  </div>
                  <div className={dim}>
                    <SectionCards board={board} />
                  </div>
                  <div className={`px-4 lg:px-6 ${dim}`}>
                    <ChartAreaInteractive board={board} onDays={onDays} />
                  </div>
                  <div className={`px-4 lg:px-6 ${dim}`}>
                    <PostTable posts={board.posts} median={board.medianPeople} />
                  </div>
                  <DataTable board={board} view={view} onView={setView} />
                </>
              ) : (
                LOADING
              )}
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
