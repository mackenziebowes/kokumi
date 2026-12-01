import type { APIRoute } from "astro";
import { docMarkdown } from "../../domain/doc-page";
import { dashboardFeaturePath, dashboardFeatureSpec } from "../../content/dashboard-feature";
import { markdownFor } from "../../content/machine";

export const GET: APIRoute = () =>
  new Response(`${markdownFor(dashboardFeaturePath).trim()}\n\n${docMarkdown(dashboardFeatureSpec)}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
