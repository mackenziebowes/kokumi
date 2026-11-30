import type { APIRoute } from "astro";
import { quickstartPath } from "../../content/quickstart";
import { quickstartMarkdown } from "../../content/quickstart-text";
import { markdownFor } from "../../content/machine";

export const GET: APIRoute = () =>
  new Response(`${markdownFor(quickstartPath).trim()}\n\n${quickstartMarkdown()}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
