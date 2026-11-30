import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"

export function SiteHeader({
  site,
  source,
  refreshing,
}: {
  site: string
  source: "fixture" | "live" | null
  refreshing: boolean
}) {
  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-2 px-4 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4" />
        <h1 className="text-base font-medium">Kokumi</h1>
        <span className="truncate text-sm text-muted-foreground">{site}</span>
        {source ? (
          <Badge variant="outline">{source === "fixture" ? "Fixture" : "Live"}</Badge>
        ) : null}
        {refreshing ? <span className="text-xs text-muted-foreground">Updating</span> : null}
      </div>
    </header>
  )
}
