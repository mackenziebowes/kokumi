import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { menus } from "../content/nav";
import { MenuPanel } from "./menu-link";

export function MegaMenu({ pathname }: { pathname: string }) {
  return (
    <NavigationMenu aria-label="Primary" viewport={false} className="static">
      <NavigationMenuList>
        {menus.map((menu) => (
          <NavigationMenuItem key={menu.id} className="static">
            <NavigationMenuTrigger>{menu.label}</NavigationMenuTrigger>
            <NavigationMenuContent data-surface="washi" className="left-4 bg-popover text-popover-foreground md:w-[min(60rem,calc(100vw-2rem))]">
              <MenuPanel menu={menu} pathname={pathname} wide />
            </NavigationMenuContent>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  );
}
