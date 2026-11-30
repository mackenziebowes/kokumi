import type { APIRoute } from "astro";
import { markdownFor } from "../content/machine";
import { realRoutes } from "../content/real-routes";
import { indexableRoutes } from "../content/routes";

export function getStaticPaths() {
  const real = realRoutes("markdown");
  return indexableRoutes()
    .filter((route) => !real.has(route.path))
    .map((route) => ({
      params: { path: route.path === "/" ? "index" : route.path.slice(1) },
      props: { path: route.path },
    }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(markdownFor(props.path), { headers: { "content-type": "text/markdown; charset=utf-8" } });
