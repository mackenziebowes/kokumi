import { useEffect, useReducer } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { menus } from "../content/nav";
import { menuClosed, menuTransition } from "../domain/menu";
import { MenuPanel } from "./menu-link";

export function MobileNavDrawer({
  pathname,
  initialOpen = false,
  openSeq = 0,
}: {
  pathname: string;
  initialOpen?: boolean;
  openSeq?: number;
}) {
  const [menu, dispatch] = useReducer(menuTransition, initialOpen ? { status: "open" } : menuClosed);

  useEffect(() => {
    if (openSeq > 0) dispatch({ type: "open" });
  }, [openSeq]);

  const section = menu.status === "section" ? menu.id : "";
  return (
    <Sheet open={menu.status !== "closed"} onOpenChange={(open) => dispatch(open ? { type: "open" } : { type: "close" })}>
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
