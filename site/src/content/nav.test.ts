import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SiteHeader } from "../components/site-header";
import { headerLinks, menus } from "./nav";
import { site } from "./site";

const root = resolve(import.meta.dir, "../..");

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
  expect(byHref.get(site.githubUrl)?.goal?.name).toBe("github_click");
  expect(byHref.get("/demo")?.goal).toEqual({ name: "demo_open", label: "Live demo" });
});

test("SiteHeader renders 5 desktop elements plus floating Search without clutter", () => {
  const html = renderToStaticMarkup(createElement(SiteHeader, { pathname: "/", surface: "basalt" }));
  const headerMatch = html.match(/<header[\s\S]*?<\/header>/);
  expect(headerMatch).toBeTruthy();
  const headerHtml = headerMatch?.[0] ?? "";

  expect(headerHtml).toContain("Kokumi");
  for (const label of ["Features", "Solutions", "Resources"]) {
    expect(headerHtml).toContain(label);
  }
  expect(headerHtml).not.toContain("Compare");
  expect(headerHtml).not.toContain("data-header-cmd");
  expect(headerHtml).not.toContain("github_click");
  expect(headerHtml).not.toContain("demo_open");

  const afterHeader = html.slice((headerMatch?.index ?? 0) + headerHtml.length);
  expect(afterHeader).toContain("data-floating-cmd");
  expect(afterHeader).toContain("⌘K");
  expect(afterHeader).not.toContain(">Search<");

  for (const rel of [
    "src/domain/nav.ts", "src/content/nav.ts", "src/content/nav-primary.ts",
    "src/content/nav-more.ts", "src/content/nav.test.ts", "src/components/site-header.tsx",
    "src/components/mega-menu.tsx", "src/components/mobile-nav.tsx", "src/components/menu-link.tsx",
    "src/styles/command-header.css", "src/domain/menu.test.ts",
  ]) {
    const len = readFileSync(resolve(root, rel), "utf8").length;
    expect(len, `${rel} (${len}) >= 5000`).toBeLessThan(5000);
  }
});
