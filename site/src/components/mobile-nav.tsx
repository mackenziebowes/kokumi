import { useReducer } from "react";
import { MenuIcon } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { menus } from "../content/nav";
import { menuClosed, menuTransition } from "../domain/menu";
import { MenuPanel } from "./menu-link";

export function MobileNav({ pathname }: { pathname: string }) {
  const [menu, dispatch] = useReducer(menuTransition, menuClosed);
  const section = menu.status === "section" ? menu.id : "";
  return (
    <Sheet open={menu.status !== "closed"} onOpenChange={(open) => dispatch(open ? { type: "open" } : { type: "close" })}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open menu" data-header-action>
          <MenuIcon />
        </Button>
      </SheetTrigger>
      <SheetContent data-surface="washi" side="right" className="w-full max-w-none overflow-y-auto sm:max-w-none" data-menu-state={menu.status}>
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <Accordion
          type="single"
          collapsible
          value={section}
          onValueChange={(id) => dispatch({ type: "toggle", id })}
          className="px-2 pb-6"
        >
          {menus.map((item) => (
            <AccordionItem key={item.id} value={item.id}>
              <AccordionTrigger>{item.label}</AccordionTrigger>
              <AccordionContent>
                <MenuPanel menu={item} pathname={pathname} />
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </SheetContent>
    </Sheet>
  );
}
