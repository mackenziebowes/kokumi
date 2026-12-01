import { useEffect, useReducer, useState } from "react"

import { DashboardShell } from "@/components/dashboard-shell.tsx"
import type { Board, RangeDays } from "@/lib/aggregate.ts"
import { filterReducer, readQuery, writeQuery, type BoardQuery } from "@/lib/board-filter.ts"
import type { DetailView } from "@/lib/views.ts"

export type LoadState =
  | { state: "loading" }
  | { state: "failed"; error: string; board: Board | null }
  | { state: "ready"; board: Board; refreshing: boolean }

const initial: BoardQuery =
  typeof window === "undefined" ? readQuery("") : readQuery(window.location.search)

// Owns the board request, the view and the filter, and keeps ?days=&view= in the URL. Layout lives in DashboardShell.
export function Dashboard() {
  const [days, setDays] = useState<RangeDays>(initial.days)
  const [view, setView] = useState<DetailView>(initial.view)
  const [filter, dispatch] = useReducer(filterReducer, initial.filter)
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

  useEffect(() => {
    const next = writeQuery({ days, view, filter })
    if (next !== window.location.search) window.history.replaceState(null, "", next)
  }, [days, view, filter])

  function onDays(next: RangeDays) {
    setDays(next)
    setLoad((cur) => (cur.state === "ready" ? { ...cur, refreshing: true } : cur))
  }

  function onView(next: DetailView) {
    setView(next)
    document.getElementById("detail")?.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <DashboardShell
      load={load}
      view={view}
      filter={filter}
      onDays={onDays}
      onView={onView}
      onFilter={(f) => dispatch({ type: "toggle", filter: f })}
      onReset={() => dispatch({ type: "reset" })}
    />
  )
}
