import type { APIRoute } from "astro";
import { comparisonMarkdown } from "../../content/vs-markdown";
import { umamiDoc } from "../../content/vs-umami";
import { markdownFor } from "../../content/machine";

export const GET: APIRoute = () =>
  new Response(`${markdownFor(umamiDoc.path).trim()}\n\n${comparisonMarkdown(umamiDoc)}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
