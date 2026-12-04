import type { APIRoute } from "astro";
import { featureByKey } from "../../content/features";
import { goalsMarkdown, goalsPath } from "../../content/goals";
import { routeByPath } from "../../content/routes";
import { statusLabel } from "../../domain/status";

export const GET: APIRoute = () => {
  const route = routeByPath(goalsPath);
  const feature = featureByKey("goals");
  const head = `# ${route?.title ?? "Goals"}\n\n${feature.oneLiner}\n\nStatus: ${statusLabel[feature.status]}`;
  const body = goalsMarkdown().trim().replace(/^#\s+Goals\s*\n+/, "");
  return new Response(`${head}\n\n${body}\n`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
};
