import type { APIRoute } from "astro";
import { dataHealthMarkdown, dataHealthPath } from "../../content/data-health";
import { featureByKey } from "../../content/features";
import { routeByPath } from "../../content/routes";
import { statusLabel } from "../../domain/status";

export const GET: APIRoute = () => {
  const route = routeByPath(dataHealthPath);
  const feature = featureByKey("data-health");
  const head = `# ${route?.title ?? "Data health alerts"}\n\n${feature.oneLiner}\n\nStatus: ${statusLabel[feature.status]}`;
  const body = dataHealthMarkdown().trim().replace(/^#\s+[^\n]+\s*\n+/, "");
  return new Response(`${head}\n\n${body}\n`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
};
