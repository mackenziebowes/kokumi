import { FlexRender } from "@tanstack/react-table"

import { columns, type PagesTable } from "@/components/page-columns.tsx"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export function PageTable({
  table,
  totalsMatchSeries,
  activePath,
  onPath,
}: {
  table: PagesTable
  totalsMatchSeries: boolean
  activePath: string | null
  onPath: (path: string) => void
}) {
  return (
    <>
      <p className="text-sm text-muted-foreground">
        People is the script. Browser is an unconfirmed browser hit on the page. Twin is the .md file. Click a path to filter by it.
        {totalsMatchSeries ? "" : " These totals cover the whole response, not the day switch."}
      </p>
      <div className="dash-panel overflow-x-auto">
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
                      {cell.column.id === "path" ? (
                        <button
                          type="button"
                          aria-pressed={activePath === row.original.path}
                          onClick={() => onPath(row.original.path)}
                          className="text-left underline-offset-4 hover:underline aria-pressed:text-[var(--vermilion)]"
                        >
                          <FlexRender cell={cell} />
                        </button>
                      ) : (
                        <FlexRender cell={cell} />
                      )}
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
    </>
  )
}
