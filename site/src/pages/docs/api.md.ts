import type { APIRoute } from "astro";
import { docMarkdown } from "../../domain/doc-page";
import { docsApiPath, docsApiSpec } from "../../content/docs-api";
import { markdownFor } from "../../content/machine";

export const GET: APIRoute = () =>
  new Response(`${markdownFor(docsApiPath).trim()}\n\n${docMarkdown(docsApiSpec)}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
