import type { APIRoute } from "astro";
import { productMarkdown } from "../content/product";

export const GET: APIRoute = () =>
  new Response(productMarkdown(), { headers: { "content-type": "text/markdown; charset=utf-8" } });
