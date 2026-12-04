import { lazy, Suspense, useCallback, useState } from "react";
import { MenuIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

const LazyMobileNavDrawer = lazy(() =>
  import("./mobile-nav-drawer").then((m) => ({ default: m.MobileNavDrawer })),
);

export function MobileNav({ pathname }: { pathname: string }) {
  const [drawerReady, setDrawerReady] = useState(false);
  const [openSeq, setOpenSeq] = useState(0);

  const openMenu = useCallback(() => {
    setDrawerReady(true);
    setOpenSeq((n) => n + 1);
  }, []);

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        aria-label="Open menu"
        data-header-action
        onClick={openMenu}
      >
        <MenuIcon />
      </Button>
      {drawerReady ? (
        <Suspense fallback={null}>
          <LazyMobileNavDrawer pathname={pathname} initialOpen openSeq={openSeq} />
        </Suspense>
      ) : null}
    </>
  );
}
