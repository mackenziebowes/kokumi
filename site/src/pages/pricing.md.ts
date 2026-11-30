import type { APIRoute } from "astro";
import { pricingMarkdown } from "../content/pricing";

export const GET: APIRoute = () =>
  new Response(pricingMarkdown(), { headers: { "content-type": "text/markdown; charset=utf-8" } });
