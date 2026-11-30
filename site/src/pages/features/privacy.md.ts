import type { APIRoute } from "astro";
import { privacyMarkdown, privacyPath } from "../../content/privacy";
import { markdownFor } from "../../content/machine";

export const GET: APIRoute = () =>
  new Response(`${markdownFor(privacyPath).trim()}\n\n${privacyMarkdown()}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
