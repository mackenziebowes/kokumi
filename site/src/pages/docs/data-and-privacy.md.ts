import type { APIRoute } from "astro";
import { docMarkdown } from "../../domain/doc-page";
import { docsPrivacyPath, docsPrivacySpec } from "../../content/docs-privacy";
import { markdownFor } from "../../content/machine";

export const GET: APIRoute = () =>
  new Response(`${markdownFor(docsPrivacyPath).trim()}\n\n${docMarkdown(docsPrivacySpec)}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
