import { useState } from "react"
import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type SortingState,
} from "@tanstack/react-table"

import type { PageRow } from "@/lib/aggregate.ts"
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

export const columns = columnHelper.columns([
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

function NumberCell({ value }: { value: number }) {
  return <span className="block text-right tabular-nums">{formatNumber(value)}</span>
}

const COLUMN_LABELS: Record<string, string> = { unrecognised: "Unrecognised", twin: "Twin" }

export function columnLabel(id: string): string {
  return COLUMN_LABELS[id] ?? id.slice(0, 1).toUpperCase() + id.slice(1)
}

export function usePageTable(pages: PageRow[]) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "people", desc: true }])
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibilityState>({})
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 })

  return useTable({
    features,
    data: pages,
    columns,
    state: { sorting, columnVisibility, columnFilters, pagination },
    getRowId: (row) => row.path,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
  })
}

export type PagesTable = ReturnType<typeof usePageTable>
