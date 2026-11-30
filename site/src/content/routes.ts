import { agents } from "./agents";
import { integrations } from "./integrations";
import { routeSpecs } from "./route-specs";
import { parentOf } from "../domain/tree";
import type { Route, RouteSpec } from "../domain/route";

function fromSpec(spec: RouteSpec): Route {
  return { ...spec, indexable: spec.kind === "page", parent: "" };
}

function build(): Route[] {
  const prelim: Route[] = [
    ...routeSpecs.map(fromSpec),
    ...agents.map((agent) => fromSpec({
      path: `/ai-traffic/agents/${agent.slug}`,
      title: agent.name,
      phase: "launch",
      kind: "page",
    })),
    ...integrations.map((item) => fromSpec({
      path: `/integrations/${item.slug}`,
      title: item.name,
      phase: "2",
      kind: "stub",
    })),
  ];
  const paths = new Set(prelim.map((route) => route.path));
  const agentBySlug = new Map(agents.map((agent) => [agent.slug, agent]));
  const integrationBySlug = new Map(integrations.map((item) => [item.slug, item]));
  return prelim.map((route) => {
    const agent = route.path.startsWith("/ai-traffic/agents/")
      ? agentBySlug.get(route.path.slice("/ai-traffic/agents/".length))
      : undefined;
    const integration = route.path.startsWith("/integrations/")
      ? integrationBySlug.get(route.path.slice("/integrations/".length))
      : undefined;
    return {
      ...route,
      parent: parentOf(route.path, paths),
      ...(agent ? { agent: { operator: agent.operator, token: agent.token, verifiable: agent.verifiable, ranges: agent.ranges } } : {}),
      ...(integration ? { integrationKind: integration.kind } : {}),
    };
  });
}

export const routes: Route[] = build();

export function routeByPath(path: string): Route | undefined {
  return routes.find((route) => route.path === path);
}

export function childrenOf(path: string): Route[] {
  return routes.filter((route) => route.parent === path);
}

export function indexableRoutes(): Route[] {
  return routes.filter((route) => route.indexable);
}

export function trail(path: string): { path: string; title: string }[] {
  const crumbs: { path: string; title: string }[] = [];
  const seen = new Set<string>();
  let current = path;
  while (current && !seen.has(current)) {
    seen.add(current);
    const route = routeByPath(current);
    if (!route) break;
    crumbs.push({ path: route.path, title: route.path === "/" ? "Home" : route.title });
    current = route.parent;
  }
  return crumbs.reverse();
}
