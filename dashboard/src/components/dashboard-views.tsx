import { AgentPanel } from "@/components/agent-panel.tsx"
import { usePageTable } from "@/components/page-columns.tsx"
import { PagePagination } from "@/components/page-pagination.tsx"
import { PageTable } from "@/components/page-table.tsx"
import { PageTools } from "@/components/page-tools.tsx"
import { PrivacyPanel } from "@/components/privacy-panel.tsx"
import { SourceList } from "@/components/source-list.tsx"
import type { Board } from "@/lib/aggregate.ts"
import { DETAIL_VIEWS, type DetailView } from "@/lib/views.ts"

// The one detail view the header nav selected. The nav is the switcher, so there are no tabs here.
export function DashboardViews({ board, view }: { board: Board; view: DetailView }) {
  const table = usePageTable(board.pages)
  const label = DETAIL_VIEWS.find((v) => v.id === view)?.label ?? "Pages"

  return (
    <section id="detail" aria-labelledby="detail-heading" className="grid scroll-mt-28 gap-4">
      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <h2 id="detail-heading" className="text-lg font-semibold">
          {label}
        </h2>
        {view === "pages" ? <PageTools table={table} /> : null}
      </div>
      {view === "pages" ? (
        <div className="grid gap-4">
          <PageTable table={table} totalsMatchSeries={board.totalsMatchSeries} />
          <PagePagination table={table} />
        </div>
      ) : null}
      {view === "sources" ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <SourceList
            title="Referring hosts"
            hint="A person is a beacon hit. Edge is every counted request."
            rows={board.referrers}
          />
          <SourceList title="Tags" hint="ref= and utm_source=, stored as one tag." rows={board.tags} />
        </div>
      ) : null}
      {view === "agents" ? <AgentPanel ledger={board.agentLedger} /> : null}
      {view === "privacy" ? <PrivacyPanel privacy={board.privacy} source={board.source} /> : null}
    </section>
  )
}
