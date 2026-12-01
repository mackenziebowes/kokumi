import type { APIRoute } from "astro";
import { docMarkdown } from "../../domain/doc-page";
import { docsSelfHostingPath, docsSelfHostingSpec } from "../../content/docs-self-hosting";
import { markdownFor } from "../../content/machine";

export const GET: APIRoute = () =>
  new Response(`${markdownFor(docsSelfHostingPath).trim()}\n\n${docMarkdown(docsSelfHostingSpec)}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
