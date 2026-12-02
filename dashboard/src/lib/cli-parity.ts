import type { RangeDays } from "./aggregate.ts"
import type { BoardFilter } from "./board-filter.ts"
import type { DetailView } from "./views.ts"

// The shipped `kokumi` command that answers the same question as the board's current state.
// Every flag here is in cli/src/domain/registry.rs. When no command filters the same slice, say so
// and fall back to the window's `moved`, rather than inventing a flag.
export type CliParity = { command: string; note: string | null }

export type CliState = {
  days: RangeDays
  view: DetailView
  filter: BoardFilter
  postPaths: readonly string[]
  healthAlert: boolean
}

export const NO_DIRECT_FILTER = "No direct CLI filter for this slice"

function moved(since: string): string {
  return `kokumi moved --since ${since} --budget 2k`
}

function quote(arg: string): string {
  return /^[A-Za-z0-9/._-]+$/.test(arg) ? arg : `'${arg.replace(/'/g, "'\\''")}'`
}

// Order: a filter names a slice, so it wins; then the view; then an alert; then the window.
export function cliParity(state: CliState): CliParity {
  const windowCmd = moved(`${state.days}d`)
  const { filter } = state
  if (filter.kind === "day") return { command: moved(filter.day), note: null }
  if (filter.kind === "path") {
    return state.postPaths.includes(filter.path)
      ? { command: `kokumi post ${quote(filter.path)}`, note: null }
      : { command: windowCmd, note: NO_DIRECT_FILTER }
  }
  if (filter.kind === "source") return { command: windowCmd, note: NO_DIRECT_FILTER }
  if (state.view === "campaigns") return { command: `kokumi campaigns --since ${state.days}d`, note: null }
  if (state.view === "agents") return { command: `kokumi citations --since ${state.days}d`, note: null }
  if (state.view === "privacy") return { command: "kokumi privacy --table", note: null }
  if (state.healthAlert) return { command: "kokumi health", note: null }
  return { command: windowCmd, note: null }
}
