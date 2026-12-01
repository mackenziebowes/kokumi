import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import { headerLinks, menus } from "../content/nav";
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
        {headerLinks.map((link) => (
          <NavigationMenuItem key={link.href}>
            <NavigationMenuLink href={link.href} aria-current={pathname === link.href ? "page" : undefined}>
              {link.label}
            </NavigationMenuLink>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  );
}
