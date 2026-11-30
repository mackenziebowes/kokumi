import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { site } from "../content/site";
import { eventAttrs } from "../ports/events";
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

export function SiteHeader({ pathname }: { pathname: string }) {
  const stars = site.stars === null ? "Kokumi on GitHub" : `Kokumi on GitHub, ${site.stars} stars`;
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
        <a href="/" className="font-semibold tracking-tight" aria-current={pathname === "/" ? "page" : undefined}>Kokumi</a>
        <div className="hidden lg:block">
          <MegaMenu pathname={pathname} />
        </div>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" asChild className="hidden lg:inline-flex">
            <a href={site.githubUrl} aria-label={stars} {...eventAttrs({ name: "github_click" })}>
              GitHub{site.stars === null ? "" : ` ${site.stars}`}
            </a>
          </Button>
          <Button variant="ghost" asChild className="hidden lg:inline-flex">
            <a href="/demo" {...eventAttrs({ name: "demo_open", label: "Live demo" })}>Live demo</a>
          </Button>
          <PrimaryCta short className="lg:hidden" />
          <PrimaryCta className="hidden lg:inline-flex" />
          <MobileNav pathname={pathname} />
        </div>
      </div>
      <StickyCta pathname={pathname} />
    </header>
  );
}
