import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { MegaMenu } from "./mega-menu";
import { MeridianMark } from "./meridian-mark";
import { MobileNav } from "./mobile-nav";
import { PrimaryCta } from "./primary-cta";

const LazyCommandPalette = lazy(() =>
  import("./command-palette").then((m) => ({ default: m.CommandPalette })),
);

function useStickyCta(pathname: string): boolean {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const long = pathname.startsWith("/features") || pathname.startsWith("/vs") || pathname.startsWith("/blog");
    if (!long) {
      setShow(false);
      return;
    }
    let raf = 0;
    const sync = () => {
      raf = 0;
      const next = window.scrollY > 480;
      setShow((prev) => (prev === next ? prev : next));
    };
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [pathname]);
  return show;
}

export function SiteHeader({
  pathname,
  surface = "washi",
}: {
  pathname: string;
  surface?: "washi" | "basalt";
}) {
  const [paletteReady, setPaletteReady] = useState(false);
  const showStickyCta = useStickyCta(pathname);

  const openPalette = useCallback(() => {
    if (paletteReady) {
      window.dispatchEvent(new CustomEvent("kokumi:open-command"));
    } else {
      setPaletteReady(true);
    }
  }, [paletteReady]);

  useEffect(() => {
    if (paletteReady) return;
    if (new URLSearchParams(window.location.search).get("cmd") === "open") {
      setPaletteReady(true);
      return;
    }
    const onOpenEvent = () => setPaletteReady(true);
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteReady(true);
      }
    };
    window.addEventListener("kokumi:open-command", onOpenEvent);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("kokumi:open-command", onOpenEvent);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [paletteReady]);

  const onBasalt = surface === "basalt";
  return (
    <>
      <header data-surface={surface} className="sticky top-0 z-40 border-b">
        <div className="mx-auto grid h-14 max-w-6xl grid-cols-[1fr_auto] items-center gap-2 px-4 lg:grid-cols-[auto_1fr_auto]">
          <a
            href="/"
            className="inline-grid grid-cols-[auto_auto] items-center gap-2 justify-self-start font-[var(--font-heading)] text-base font-semibold tracking-tight"
            aria-current={pathname === "/" ? "page" : undefined}
          >
            <MeridianMark />
            <span>Kokumi</span>
          </a>
          <div className="hidden lg:block">
            <MegaMenu pathname={pathname} />
          </div>
          <div className="grid auto-cols-max grid-flow-col items-center gap-1.5 justify-self-end">
            <PrimaryCta short tone={onBasalt ? "on-basalt" : "default"} className="lg:hidden" />
            <PrimaryCta tone={onBasalt ? "on-basalt" : "default"} className="hidden lg:inline-flex" />
            <MobileNav pathname={pathname} />
          </div>
        </div>
      </header>

      {showStickyCta ? (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background p-3 lg:hidden">
          <PrimaryCta />
        </div>
      ) : null}

      <button
        type="button"
        onClick={openPalette}
        data-floating-cmd
        aria-label="Open command palette"
        aria-keyshortcuts="Meta+k Control+k"
        className={`fixed right-4 z-40 grid h-10 w-10 place-items-center border transition-colors lg:h-9 lg:w-auto lg:px-3 ${
          showStickyCta ? "bottom-[4.5rem] lg:bottom-4" : "bottom-4"
        }`}
      >
        <Search className="size-4 lg:hidden" aria-hidden="true" />
        <kbd className="hidden font-mono text-xs leading-none tracking-[0.06em] lg:inline">⌘K</kbd>
      </button>

      {paletteReady ? (
        <Suspense fallback={null}>
          <LazyCommandPalette initialOpen />
        </Suspense>
      ) : null}
    </>
  );
}
