import type { APIRoute } from "astro";
import { featureByKey } from "../../content/features";
import { importMarkdown, importPath } from "../../content/import";
import { routeByPath } from "../../content/routes";
import { statusLabel } from "../../domain/status";

export const GET: APIRoute = () => {
  const route = routeByPath(importPath);
  const feature = featureByKey("import");
  const head = `# ${route?.title ?? "Umami and Plausible importer"}\n\n${feature.oneLiner}\n\nStatus: ${statusLabel[feature.status]}`;
  const body = importMarkdown().trim().replace(/^#\s+[^\n]+\s*\n+/, "");
  return new Response(`${head}\n\n${body}\n`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
};
