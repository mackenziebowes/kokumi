import { useState } from "react"
import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  FlexRender,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type SortingState,
} from "@tanstack/react-table"
import { Bar, BarChart, XAxis, YAxis } from "recharts"
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
  Columns3Icon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Board, PageRow } from "@/lib/aggregate.ts"
import { formatNumber } from "@/lib/format.ts"

const features = tableFeatures({
  columnFilteringFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
})

const columnHelper = createColumnHelper<typeof features, PageRow>()

const columns = columnHelper.columns([
  columnHelper.accessor("path", {
    header: "Page",
    enableHiding: false,
    filterFn: (row, columnId, filterValue) => {
      const query = String(filterValue ?? "").trim().toLowerCase()
      if (!query) return true
      return String(row.getValue(columnId)).toLowerCase().includes(query)
    },
    cell: ({ row }) => (
      <span className="block font-mono text-xs whitespace-nowrap">{row.original.path}</span>
    ),
  }),
  columnHelper.accessor("people", {
    header: "People",
    cell: ({ getValue }) => <NumberCell value={getValue()} />,
  }),
  columnHelper.accessor("agents", {
    header: "Agents",
    cell: ({ getValue }) => <NumberCell value={getValue()} />,
  }),
  columnHelper.accessor("browser", {
    header: "Browser",
    cell: ({ getValue }) => <NumberCell value={getValue()} />,
  }),
  columnHelper.accessor("unrecognised", {
    header: "Unrecognised",
    cell: ({ getValue }) => <NumberCell value={getValue()} />,
  }),
  columnHelper.accessor("twin", {
    header: "Twin",
    cell: ({ getValue }) => <NumberCell value={getValue()} />,
  }),
])

const agentChartConfig = {
  hits: { label: "Hits", color: "var(--foreground)" },
} satisfies ChartConfig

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
  const [sorting, setSorting] = useState<SortingState>([{ id: "people", desc: true }])
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({})
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 })

  const table = useTable({
    features,
    data: board.pages,
    columns,
    state: { sorting, columnVisibility, columnFilters, pagination },
    getRowId: (row) => row.path,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
  })

  const query = String(table.getColumn("path")?.getFilterValue() ?? "")
  const agentRows = board.agentProducts.map((row) => ({
    name: `${row.product}, ${row.status}`,
    hits: row.n,
  }))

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
        {view === "pages" ? (
          <div className="flex items-center gap-2">
            <Input
              id="page-filter"
              name="page-filter"
              value={query}
              onChange={(event) => {
                table.getColumn("path")?.setFilterValue(event.target.value)
                table.setPageIndex(0)
              }}
              placeholder="Filter pages"
              className="h-8 w-40 lg:w-56"
              aria-label="Filter pages"
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Columns3Icon data-icon="inline-start" />
                  Columns
                  <ChevronDownIcon data-icon="inline-end" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                {table
                  .getAllColumns()
                  .filter((column) => column.getCanHide())
                  .map((column) => (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      checked={column.getIsVisible()}
                      onCheckedChange={(checked) => column.toggleVisibility(!!checked)}
                    >
                      {columnLabel(column.id)}
                    </DropdownMenuCheckboxItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : (
          <span />
        )}
      </div>

      <TabsContent value="pages" className="flex flex-col gap-4 px-4 lg:px-6">
        <p className="text-sm text-muted-foreground">
          People is the script. Browser is an unconfirmed browser hit on the page. Twin is the .md file.
          {board.totalsMatchSeries ? "" : " These totals cover the whole response, not the day switch."}
        </p>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id} className={header.column.id === "path" ? "" : "text-right"}>
                      {header.isPlaceholder ? null : (
                        <button
                          type="button"
                          className={
                            header.column.getCanSort()
                              ? "inline-flex items-center gap-1 hover:text-foreground"
                              : undefined
                          }
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <FlexRender header={header} />
                          {header.column.getIsSorted() === "asc"
                            ? " ↑"
                            : header.column.getIsSorted() === "desc"
                              ? " ↓"
                              : null}
                        </button>
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        <FlexRender cell={cell} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-24 text-center">
                    No rows in this window.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div className="text-sm text-muted-foreground">
            {formatNumber(table.getFilteredRowModel().rows.length)} pages
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-2 lg:flex">
              <Label htmlFor="rows-per-page" className="text-sm font-medium">
                Rows per page
              </Label>
              <Select
                value={`${table.state.pagination.pageSize}`}
                onValueChange={(value) => table.setPageSize(Number(value))}
              >
                <SelectTrigger size="sm" className="w-16" id="rows-per-page">
                  <SelectValue placeholder={table.state.pagination.pageSize} />
                </SelectTrigger>
                <SelectContent side="top">
                  <SelectGroup>
                    {[10, 20, 50].map((pageSize) => (
                      <SelectItem key={pageSize} value={`${pageSize}`}>
                        {pageSize}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="text-sm font-medium tabular-nums">
              Page {table.state.pagination.pageIndex + 1} of {table.getPageCount() || 1}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                className="hidden size-8 lg:flex"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">First page</span>
                <ChevronsLeftIcon />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Previous page</span>
                <ChevronLeftIcon />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="size-8"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Next page</span>
                <ChevronRightIcon />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="hidden size-8 lg:flex"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Last page</span>
                <ChevronsRightIcon />
              </Button>
            </div>
          </div>
        </div>
      </TabsContent>

      <TabsContent value="sources" className="grid gap-6 px-4 lg:grid-cols-2 lg:px-6">
        <SourceList
          title="Referring hosts"
          hint="A person is a beacon hit. Edge is every counted request."
          rows={board.referrers}
        />
        <SourceList title="Tags" hint="ref= and utm_source=, stored as one tag." rows={board.tags} />
      </TabsContent>

      <TabsContent value="agents" className="flex flex-col gap-4 px-4 lg:px-6">
        <p className="text-sm text-muted-foreground">
          Verified means the IP was on the operator's published list. Claimed means the user agent named them and the IP did not.
        </p>
        <div className="overflow-hidden rounded-lg border p-4">
          <ChartContainer
            config={agentChartConfig}
            className="aspect-auto w-full"
            style={{ height: Math.max(180, agentRows.length * 32) }}
          >
            <BarChart data={agentRows} layout="vertical" margin={{ left: 8, right: 16 }}>
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={176}
                tickLine={false}
                axisLine={false}
              />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Bar dataKey="hits" fill="var(--color-hits)" radius={4} />
            </BarChart>
          </ChartContainer>
        </div>
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Operator</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Hits</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {board.agentProducts.length ? (
                board.agentProducts.map((row) => (
                  <TableRow key={`${row.status}-${row.operator}-${row.product}`}>
                    <TableCell>{row.operator}</TableCell>
                    <TableCell>{row.product}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{row.status === "verified" ? "Verified" : "Claimed"}</Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(row.n)}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    No agent rows in this response.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </TabsContent>
    </Tabs>
  )
}

function NumberCell({ value }: { value: number }) {
  return <span className="block text-right tabular-nums">{formatNumber(value)}</span>
}

function columnLabel(id: string): string {
  if (id === "unrecognised") return "Unrecognised"
  if (id === "twin") return "Twin"
  return id.slice(0, 1).toUpperCase() + id.slice(1)
}

function SourceList({
  title,
  hint,
  rows,
}: {
  title: string
  hint: string
  rows: Board["referrers"]
}) {
  return (
    <div className="flex flex-col gap-2">
      <div>
        <h2 className="text-sm font-medium">{title}</h2>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="text-right">People</TableHead>
              <TableHead className="text-right">Edge</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((row) => (
                <TableRow key={row.name}>
                  <TableCell className="max-w-56 whitespace-normal break-all">{row.name}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(row.people)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(row.edge)}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={3} className="h-24 text-center">
                  None in this response.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
