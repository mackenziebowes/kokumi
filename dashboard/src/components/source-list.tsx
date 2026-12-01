import type { Board } from "@/lib/aggregate.ts"
import { formatNumber } from "@/lib/format.ts"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export function SourceList({
  title,
  hint,
  rows,
  active,
  onSource,
}: {
  title: string
  hint: string
  rows: Board["referrers"]
  active: string | null
  onSource: (name: string) => void
}) {
  return (
    <div className="grid gap-2">
      <div>
        <h2 className="text-sm font-medium">{title}</h2>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      <div className="dash-panel overflow-x-auto">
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
                  <TableCell className="max-w-56 whitespace-normal break-all">
                    <button
                      type="button"
                      aria-pressed={active === row.name}
                      onClick={() => onSource(row.name)}
                      className="text-left underline-offset-4 hover:underline aria-pressed:text-[var(--vermilion)]"
                    >
                      {row.name}
                    </button>
                  </TableCell>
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
