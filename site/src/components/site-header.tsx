import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { site } from "../content/site";
import { eventAttrs } from "../ports/events";
import { CommandPalette } from "./command-palette";
import { MegaMenu } from "./mega-menu";
import { MobileNav } from "./mobile-nav";
import { PrimaryCta } from "./primary-cta";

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

function openPalette() {
  window.dispatchEvent(new CustomEvent("kokumi:open-command"));
}

export function MeridianMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
      <line x1="8" y1="1.5" x2="8" y2="14.5" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.2" />
      <line x1="4" y1="4.5" x2="8" y2="4.5" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
      <line x1="4" y1="11.5" x2="8" y2="11.5" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
      <circle cx="8" cy="8" r="2.6" fill="var(--band-moved)" />
    </svg>
  );
}

export function SiteHeader({
  pathname,
  surface = "washi",
}: {
  pathname: string;
  surface?: "washi" | "basalt";
}) {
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
              className="inline-flex h-8 items-center gap-2 rounded-lg border px-2.5 text-xs transition-colors"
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
        <StickyCta pathname={pathname} />
      </header>
      <CommandPalette />
    </>
  );
}
