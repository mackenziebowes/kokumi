import type { APIRoute } from "astro";
import { developersMarkdown } from "../../content/developers";

export const GET: APIRoute = () =>
  new Response(developersMarkdown(), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
