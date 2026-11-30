import { expect, test } from "bun:test";
import { featureByKey } from "./features";
import { isFooterLinkVisible, footerColumns } from "./footer";
import { unreachableRoutes } from "./links";
import { routeByPath, routes } from "./routes";

test("every route is reachable from the home page", () => {
  expect(unreachableRoutes()).toEqual([]);
});

test("later footer links stay hidden while launch links stay", () => {
  const security = footerColumns.flatMap((column) => column.links).find((link) => link.href === "/security");
  const pricing = footerColumns.flatMap((column) => column.links).find((link) => link.href === "/pricing");
  expect(security && isFooterLinkVisible(security)).toBe(false);
  expect(pricing && isFooterLinkVisible(pricing)).toBe(true);
});

test("feature pages use the registry path", () => {
  for (const route of routes) {
    if (!route.feature) continue;
    const feature = featureByKey(route.feature);
    const samePage = feature.path === route.path;
    const shared = route.path.startsWith("/switch/") || route.path === "/gallery" || route.path === "/tools/link-builder" || route.path === "/status" || route.path === "/signup" || route.path === "/login";
    expect(samePage || shared).toBe(true);
  }
});

test("stubs are left out of the index", () => {
  expect(routeByPath("/features/digest")?.indexable).toBe(false);
  expect(routeByPath("/features/ai-traffic")?.indexable).toBe(true);
  expect(routeByPath("/ai-traffic/agents/claudebot")?.agent?.verifiable).toBe(false);
});
