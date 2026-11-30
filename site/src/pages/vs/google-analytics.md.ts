import type { APIRoute } from "astro";
import { comparisonMarkdown } from "../../content/vs-markdown";
import { gaDoc } from "../../content/vs-ga";
import { markdownFor } from "../../content/machine";

export const GET: APIRoute = () =>
  new Response(`${markdownFor(gaDoc.path).trim()}\n\n${comparisonMarkdown(gaDoc)}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
