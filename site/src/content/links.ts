import { resolveCta } from "../domain/cta";
import { footerColumns, isFooterLinkVisible } from "./footer";
import { headerLinks, menus } from "./nav";
import { childrenOf, routes } from "./routes";
import { liveCta, site } from "./site";

export const pageLinks: Record<string, { href: string; label: string }[]> = {
  "/blog": [{ href: "/blog/rss.xml", label: "RSS" }],
  "/changelog": [{ href: "/changelog/rss.xml", label: "RSS" }],
  "/docs": [{ href: `${site.githubUrl}#readme`, label: "Repository README" }],
  "/open-source": [{ href: site.githubUrl, label: "Repository" }],
};

function add(edges: Map<string, string[]>, from: string, href: string) {
  const path = href.split("?")[0]?.split("#")[0] ?? href;
  if (!path.startsWith("/")) return;
  const list = edges.get(from) ?? [];
  list.push(path);
  edges.set(from, list);
}

export function linkEdges(): Map<string, string[]> {
  const edges = new Map<string, string[]>();
  for (const link of headerLinks) add(edges, "/", link.href);
  for (const menu of menus) {
    add(edges, "/", menu.featured.href);
    for (const link of menu.bottom ?? []) add(edges, "/", link.href);
    for (const column of menu.columns) {
      for (const link of column.links) add(edges, "/", link.href);
    }
  }
  for (const column of footerColumns) {
    for (const link of column.links) {
      if (isFooterLinkVisible(link)) add(edges, "/", link.href);
    }
  }
  for (const route of routes) {
    for (const child of childrenOf(route.path)) add(edges, route.path, child.path);
    const pair = resolveCta(site.ctaMode, route.audience ?? "default");
    add(edges, route.path, liveCta(pair.primary).href);
    add(edges, route.path, liveCta(pair.secondary).href);
    for (const extra of pageLinks[route.path] ?? []) add(edges, route.path, extra.href);
  }
  return edges;
}

export function unreachableRoutes(): string[] {
  const edges = linkEdges();
  const seen = new Set<string>(["/"]);
  const queue = ["/"];
  while (queue.length) {
    const current = queue.pop() ?? "/";
    for (const next of edges.get(current) ?? []) {
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return routes.map((route) => route.path).filter((path) => !seen.has(path));
}
