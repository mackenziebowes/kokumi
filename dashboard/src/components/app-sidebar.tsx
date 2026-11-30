import type { ComponentProps } from "react"
import { BotIcon, FileTextIcon, LayoutDashboardIcon, Share2Icon } from "lucide-react"

import { NavMain } from "@/components/nav-main.tsx"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const items = [
  { id: "overview", title: "Overview", icon: <LayoutDashboardIcon /> },
  { id: "pages", title: "Pages", icon: <FileTextIcon /> },
  { id: "sources", title: "Sources", icon: <Share2Icon /> },
  { id: "agents", title: "Agents", icon: <BotIcon /> },
]

export function AppSidebar({
  site,
  active,
  onSelect,
  ...props
}: Omit<ComponentProps<typeof Sidebar>, "onSelect"> & {
  site: string
  active: string
  onSelect: (id: string) => void
}) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              onClick={() => onSelect("overview")}
            >
              <span className="text-base font-semibold">Kokumi</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <p className="px-2 text-xs text-muted-foreground">{site}</p>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={items} active={active} onSelect={onSelect} />
      </SidebarContent>
      <SidebarFooter>
        <p className="px-2 pb-2 text-xs text-muted-foreground">The read token stays on the server.</p>
      </SidebarFooter>
    </Sidebar>
  )
}
