import type { APIRoute } from "astro";
import { docsHubMarkdown } from "../content/docs-hub";

export const GET: APIRoute = () =>
  new Response(docsHubMarkdown(), { headers: { "content-type": "text/markdown; charset=utf-8" } });
