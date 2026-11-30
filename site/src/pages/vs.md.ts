import type { APIRoute } from "astro";
import { indexMarkdown } from "../content/vs-markdown";
import { vsIndex } from "../content/vs-index";
import { markdownFor } from "../content/machine";

export const GET: APIRoute = () =>
  new Response(`${markdownFor(vsIndex.path).trim()}\n\n${indexMarkdown()}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
