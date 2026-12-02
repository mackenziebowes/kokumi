import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { site } from "../content/site";
import { eventAttrs } from "../ports/events";
import { MegaMenu } from "./mega-menu";
import { MeridianMark } from "./meridian-mark";
import { MobileNav } from "./mobile-nav";
import { PrimaryCta } from "./primary-cta";

const LazyCommandPalette = lazy(() =>
  import("./command-palette").then((m) => ({ default: m.CommandPalette })),
);

function StickyCta({ pathname }: { pathname: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const long = pathname.startsWith("/features") || pathname.startsWith("/vs") || pathname.startsWith("/blog");
    if (!long) return;
    const onScroll = () => setShow(window.scrollY > 480);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);
  if (!show) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background p-3 lg:hidden">
      <PrimaryCta />
    </div>
  );
}

export function SiteHeader({
  pathname,
  surface = "washi",
}: {
  pathname: string;
  surface?: "washi" | "basalt";
}) {
  const [paletteReady, setPaletteReady] = useState(false);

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

  const stars = site.stars === null ? "Kokumi on GitHub" : `Kokumi on GitHub, ${site.stars} stars`;
  const onBasalt = surface === "basalt";
  return (
    <>
      <header data-surface={surface} className="sticky top-0 z-40 border-b">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
          <a
            href="/"
            className="inline-flex items-center gap-2 font-[var(--font-heading)] text-base font-semibold tracking-tight"
            aria-current={pathname === "/" ? "page" : undefined}
          >
            <MeridianMark />
            <span>Kokumi</span>
          </a>
          <div className="hidden lg:block">
            <MegaMenu pathname={pathname} />
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={openPalette}
              data-header-cmd
              aria-label="Open command palette"
              className="inline-flex h-8 items-center gap-2 border px-2.5 text-xs transition-colors"
            >
              <Search className="size-3.5" aria-hidden="true" />
              <span className="hidden xl:inline">Search</span>
              <kbd className="font-mono text-xs leading-none tracking-[0.06em] opacity-85">⌘K</kbd>
            </button>
            <Button variant="ghost" asChild className="hidden lg:inline-flex" data-header-action>
              <a href={site.githubUrl} aria-label={stars} {...eventAttrs({ name: "github_click" })}>
                GitHub{site.stars === null ? "" : ` ${site.stars}`}
              </a>
            </Button>
            <Button variant="ghost" asChild className="hidden lg:inline-flex" data-header-action>
              <a href="/demo" {...eventAttrs({ name: "demo_open", label: "Live demo" })}>Live demo</a>
            </Button>
            <PrimaryCta short tone={onBasalt ? "on-basalt" : "default"} className="lg:hidden" />
            <PrimaryCta tone={onBasalt ? "on-basalt" : "default"} className="hidden lg:inline-flex" />
            <MobileNav pathname={pathname} />
          </div>
        </div>
      </header>
      <StickyCta pathname={pathname} />
      {paletteReady ? (
        <Suspense fallback={null}>
          <LazyCommandPalette initialOpen />
        </Suspense>
      ) : null}
    </>
  );
}
