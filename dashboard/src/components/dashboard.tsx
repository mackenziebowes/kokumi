import { useEffect, useState } from "react"

import { DashboardShell } from "@/components/dashboard-shell.tsx"
import type { Board, RangeDays } from "@/lib/aggregate.ts"
import { isDetailView, type DetailView } from "@/lib/views.ts"

export type LoadState =
  | { state: "loading" }
  | { state: "failed"; error: string; board: Board | null }
  | { state: "ready"; board: Board; refreshing: boolean }

function initialView(): DetailView {
  if (typeof window === "undefined") return "pages"
  const v = new URLSearchParams(window.location.search).get("view")
  return isDetailView(v) ? v : "pages"
}

// Owns the board request and the view. Layout lives in DashboardShell.
export function Dashboard() {
  const [days, setDays] = useState<RangeDays>(14)
  const [view, setView] = useState<DetailView>(initialView)
  const [load, setLoad] = useState<LoadState>({ state: "loading" })

  useEffect(() => {
    const ac = new AbortController()
    void fetch(`/api/board?days=${days}`, { signal: ac.signal })
      .then(async (res) => {
        const body = (await res.json()) as Board | { error?: string }
        if (!res.ok) throw new Error("error" in body && body.error ? body.error : `Board request failed (${res.status})`)
        setLoad({ state: "ready", board: body as Board, refreshing: false })
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return
        const error = err instanceof Error ? err.message : "Board request failed"
        setLoad((cur) => ({ state: "failed", error, board: cur.state === "loading" ? null : cur.board }))
      })
    return () => ac.abort()
  }, [days])

  function onDays(next: RangeDays) {
    setDays(next)
    setLoad((cur) => (cur.state === "ready" ? { ...cur, refreshing: true } : cur))
  }

  function onView(next: DetailView) {
    setView(next)
    document.getElementById("detail")?.scrollIntoView({ behavior: "smooth" })
  }

  return <DashboardShell load={load} view={view} onDays={onDays} onView={onView} />
}
