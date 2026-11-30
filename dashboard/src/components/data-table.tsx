import { AgentPanel } from "@/components/agent-panel.tsx"
import { usePageTable } from "@/components/page-columns.tsx"
import { PagePagination } from "@/components/page-pagination.tsx"
import { PageTable } from "@/components/page-table.tsx"
import { PageTools } from "@/components/page-tools.tsx"
import { SourceList } from "@/components/source-list.tsx"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Board } from "@/lib/aggregate.ts"

export type DetailView = "pages" | "sources" | "agents"

export function DataTable({
  board,
  view,
  onView,
}: {
  board: Board
  view: DetailView
  onView: (view: DetailView) => void
}) {
  const table = usePageTable(board.pages)

  return (
    <Tabs
      value={view}
      onValueChange={(next) => {
        if (next === "pages" || next === "sources" || next === "agents") onView(next)
      }}
      className="w-full flex-col justify-start gap-6"
    >
      <div id="detail" className="flex items-center justify-between px-4 lg:px-6">
        <Label htmlFor="view-selector" className="sr-only">
          View
        </Label>
        <Select value={view} onValueChange={(next) => onView(next as DetailView)}>
          <SelectTrigger className="flex w-fit @4xl/main:hidden" size="sm" id="view-selector">
            <SelectValue placeholder="Pages" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="pages">Pages</SelectItem>
              <SelectItem value="sources">Sources</SelectItem>
              <SelectItem value="agents">Agents</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
        <TabsList className="hidden @4xl/main:flex">
          <TabsTrigger value="pages">
            Pages <Badge variant="secondary">{board.pages.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="sources">
            Sources <Badge variant="secondary">{board.referrers.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="agents">
            Agents <Badge variant="secondary">{board.agentProducts.length}</Badge>
          </TabsTrigger>
        </TabsList>
        {view === "pages" ? <PageTools table={table} /> : <span />}
      </div>

      <TabsContent value="pages" className="flex flex-col gap-4 px-4 lg:px-6">
        <PageTable table={table} totalsMatchSeries={board.totalsMatchSeries} />
        <PagePagination table={table} />
      </TabsContent>

      <TabsContent value="sources" className="grid gap-6 px-4 lg:grid-cols-2 lg:px-6">
        <SourceList
          title="Referring hosts"
          hint="A person is a beacon hit. Edge is every counted request."
          rows={board.referrers}
        />
        <SourceList title="Tags" hint="ref= and utm_source=, stored as one tag." rows={board.tags} />
      </TabsContent>

      <AgentPanel products={board.agentProducts} />
    </Tabs>
  )
}
