import type { APIRoute } from "astro";
import { aiTrafficPath } from "../content/ai-traffic";
import { productPath } from "../content/product";
import { quickstartPath } from "../content/quickstart";
import { markdownFor } from "../content/machine";
import { privacyPath } from "../content/privacy";
import { indexableRoutes } from "../content/routes";

export function getStaticPaths() {
  return indexableRoutes().filter((route) => route.path !== aiTrafficPath && route.path !== productPath && route.path !== privacyPath && route.path !== quickstartPath).map((route) => ({
    params: { path: route.path === "/" ? "index" : route.path.slice(1) },
    props: { path: route.path },
  }));
}

export const GET: APIRoute = ({ props }) =>
  new Response(markdownFor(props.path), { headers: { "content-type": "text/markdown; charset=utf-8" } });
