import { ChevronDownIcon, Columns3Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { columnLabel, type PagesTable } from "@/components/page-columns.tsx"

export function PageTools({ table }: { table: PagesTable }) {
  const query = String(table.getColumn("path")?.getFilterValue() ?? "")

  return (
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
  )
}
