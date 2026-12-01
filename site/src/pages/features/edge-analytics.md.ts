import type { APIRoute } from "astro";
import { docMarkdown } from "../../domain/doc-page";
import { edgeAnalyticsPath, edgeAnalyticsSpec } from "../../content/edge-analytics";
import { markdownFor } from "../../content/machine";

export const GET: APIRoute = () =>
  new Response(`${markdownFor(edgeAnalyticsPath).trim()}\n\n${docMarkdown(edgeAnalyticsSpec)}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
