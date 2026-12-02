// The detail views the shell can show. One list feeds the nav, the URL and the CLI strip.
export type DetailView = "pages" | "sources" | "campaigns" | "agents" | "privacy"

export const DETAIL_VIEWS: readonly { id: DetailView; label: string }[] = [
  { id: "pages", label: "Pages" },
  { id: "sources", label: "Sources" },
  { id: "campaigns", label: "Campaigns" },
  { id: "agents", label: "Agents" },
  { id: "privacy", label: "Privacy" },
]

export function isDetailView(value: unknown): value is DetailView {
  return DETAIL_VIEWS.some((v) => v.id === value)
}
