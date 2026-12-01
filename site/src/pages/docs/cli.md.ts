import type { APIRoute } from "astro";
import { docMarkdown } from "../../domain/doc-page";
import { docsCliPath, docsCliSpec } from "../../content/docs-cli";
import { markdownFor } from "../../content/machine";

export const GET: APIRoute = () =>
  new Response(`${markdownFor(docsCliPath).trim()}\n\n${docMarkdown(docsCliSpec)}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
