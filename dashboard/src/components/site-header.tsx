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
        <span className="inline-flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <line x1="8" y1="1.5" x2="8" y2="14.5" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.2" />
            <circle cx="8" cy="8" r="2.6" fill="var(--band-moved)" />
          </svg>
          <h1 className="text-base font-semibold tracking-tight">Kokumi</h1>
        </span>
        <span className="truncate font-mono text-xs text-muted-foreground">{site}</span>
        {source ? (
          <Badge variant="outline" className="font-mono text-xs">{source === "fixture" ? "Fixture" : "Live"}</Badge>
        ) : null}
        {refreshing ? <span className="text-xs text-muted-foreground">Updating</span> : null}
      </div>
    </header>
  )
}
