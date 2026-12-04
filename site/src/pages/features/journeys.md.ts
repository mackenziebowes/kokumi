import type { APIRoute } from "astro";
import { featureByKey } from "../../content/features";
import { journeysMarkdown, journeysPath } from "../../content/journeys";
import { routeByPath } from "../../content/routes";
import { statusLabel } from "../../domain/status";

export const GET: APIRoute = () => {
  const route = routeByPath(journeysPath);
  const feature = featureByKey("journeys");
  const head = `# ${route?.title ?? "Page to page clicks and tool use"}\n\n${feature.oneLiner}\n\nStatus: ${statusLabel[feature.status]}`;
  const body = journeysMarkdown().trim().replace(/^#\s+[^\n]+\s*\n+/, "");
  return new Response(`${head}\n\n${body}\n`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
};
