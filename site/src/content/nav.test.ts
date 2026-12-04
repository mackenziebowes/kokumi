import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SiteHeader } from "../components/site-header";
import { headerLinks, menus } from "./nav";
import { site } from "./site";

const root = resolve(import.meta.dir, "../..");
const readSrc = (rel: string) => readFileSync(resolve(root, rel), "utf8");

test("nav defines 3 menus (Features, Solutions, Resources) and empty headerLinks", () => {
  expect(headerLinks).toEqual([]);
  expect(menus.map((m) => m.label)).toEqual(["Features", "Solutions", "Resources"]);

  const resources = menus.find((m) => m.id === "resources");
  expect(resources).toBeDefined();
  const allLinks = [
    ...(resources?.columns.flatMap((c) => c.links) ?? []),
    ...(resources?.bottom ?? []),
  ];
  const byHref = new Map(allLinks.map((l) => [l.href, l]));

  for (const href of [
    "/pricing", "/docs", "/demo", site.githubUrl,
    "/vs", "/vs/umami", "/vs/plausible", "/vs/google-analytics", "/vs/cloudflare-web-analytics",
    "/switch/umami", "/switch/plausible", "/switch/google-analytics",
  ]) {
    expect(byHref.has(href), `Resources missing ${href}`).toBe(true);
  }
  expect(allLinks.some((l) => l.href.startsWith("/vs"))).toBe(true);
  expect(allLinks.some((l) => l.href.startsWith("/switch/"))).toBe(true);
  expect(byHref.get(site.githubUrl)?.goal?.name).toBe("github_click");
  expect(byHref.get("/demo")?.goal).toEqual({ name: "demo_open", label: "Live demo" });
});

test("SiteHeader renders 5 desktop elements and clean floating command trigger", () => {
  const html = renderToStaticMarkup(createElement(SiteHeader, { pathname: "/", surface: "basalt" }));
  const headerMatch = html.match(/<header[\s\S]*?<\/header>/);
  expect(headerMatch).toBeTruthy();
  const headerHtml = headerMatch?.[0] ?? "";

  const triggers = [...headerHtml.matchAll(/data-slot="navigation-menu-trigger"[^>]*>([^<]+)</g)].map((m) => m[1].trim());
  expect(triggers).toEqual(["Features", "Solutions", "Resources"]);

  const interactive = [...headerHtml.matchAll(/<(a|button)\b([^>]*)>([\s\S]*?)<\/\1>/g)];
  const desktop = interactive.filter(([, , attrs]) => !attrs.includes("lg:hidden"));
  expect(desktop).toHaveLength(5);
  expect(desktop[0]?.[1]).toBe("a");
  expect(desktop[0]?.[2]).toContain('href="/"');
  expect(desktop[0]?.[3]).toContain("Kokumi");
  expect(desktop.slice(1, 4).every(([, tag, attrs]) => tag === "button" && attrs.includes('data-slot="navigation-menu-trigger"'))).toBe(true);
  expect(desktop[4]?.[1]).toBe("a");
  expect(desktop[4]?.[2]).toContain("hidden lg:inline-flex");
  expect(desktop[4]?.[3]).toContain("Deploy free");

  for (const banned of ["Compare", "data-header-cmd", "github_click", "demo_open"]) {
    expect(headerHtml).not.toContain(banned);
  }
  expect(headerHtml).not.toMatch(/href="\/(?:pricing|docs)"/);

  const afterHeader = html.slice((headerMatch?.index ?? 0) + headerHtml.length);
  const cmdHtml = afterHeader.match(/<button\b[^>]*data-floating-cmd[^>]*>[\s\S]*?<\/button>/)?.[0] ?? "";
  expect(cmdHtml).toContain('aria-label="Open command palette"');
  expect(cmdHtml).toContain('aria-keyshortcuts="Meta+k Control+k"');
  expect(cmdHtml).toMatch(/<svg\b[^>]*class="[^"]*lg:hidden[^"]*"/);
  expect(cmdHtml).toMatch(/<kbd\b[^>]*class="[^"]*lg:inline[^"]*"[^>]*>⌘K<\/kbd>/);
  expect(cmdHtml).toContain("bottom-4");
  expect(cmdHtml).not.toContain("Search");

  expect(readSrc("src/components/site-header.tsx")).toContain('showStickyCta ? "bottom-[4.5rem] lg:bottom-4" : "bottom-4"');
});

test("MobileNavDrawer renders only the 3 menu accordions without duplicate bottom links", () => {
  const drawerSrc = readSrc("src/components/mobile-nav-drawer.tsx");
  const mobileNavSrc = readSrc("src/components/mobile-nav.tsx");

  expect(drawerSrc).toContain("menus.map");
  expect(drawerSrc).toContain("<AccordionItem");
  expect(drawerSrc).toContain("<MenuPanel menu={item}");
  for (const banned of ["headerLinks", "PrimaryCta", "github_click", "demo_open"]) {
    expect(drawerSrc).not.toContain(banned);
  }
  expect(drawerSrc).not.toMatch(/<\/Accordion>[\s\S]*<(?:a|Button)\b/);
  expect(mobileNavSrc).not.toContain("headerLinks");
  expect(mobileNavSrc).not.toContain("PrimaryCta");
});

test("all nav-related source and test files stay under 5000 characters", () => {
  for (const rel of [
    "src/domain/nav.ts", "src/content/nav.ts", "src/content/nav-primary.ts",
    "src/content/nav-more.ts", "src/content/nav.test.ts", "src/components/site-header.tsx",
    "src/components/mega-menu.tsx", "src/components/mobile-nav.tsx", "src/components/mobile-nav-drawer.tsx",
    "src/components/menu-link.tsx", "src/styles/command-header.css", "src/domain/menu.test.ts",
  ]) {
    const len = readSrc(rel).length;
    expect(len, `${rel} (${len}) >= 5000`).toBeLessThan(5000);
  }
});
