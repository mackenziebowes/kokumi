// The detail views the shell can show. One list feeds the nav, the URL and the CLI strip.
export type DetailView = "pages" | "sources" | "agents"

export const DETAIL_VIEWS: readonly { id: DetailView; label: string }[] = [
  { id: "pages", label: "Pages" },
  { id: "sources", label: "Sources" },
  { id: "agents", label: "Agents" },
]

export function isDetailView(value: unknown): value is DetailView {
  return DETAIL_VIEWS.some((v) => v.id === value)
}
