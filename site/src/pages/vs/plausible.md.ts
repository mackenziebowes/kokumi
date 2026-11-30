import type { APIRoute } from "astro";
import { comparisonMarkdown } from "../../content/vs-markdown";
import { plausibleDoc } from "../../content/vs-plausible";
import { markdownFor } from "../../content/machine";

export const GET: APIRoute = () =>
  new Response(`${markdownFor(plausibleDoc.path).trim()}\n\n${comparisonMarkdown(plausibleDoc)}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
