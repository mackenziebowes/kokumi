import type { APIRoute } from "astro";
import { cliMarkdown, cliPath } from "../../content/cli";
import { featureByKey } from "../../content/features";
import { routeByPath } from "../../content/routes";
import { statusLabel } from "../../domain/status";

export const GET: APIRoute = () => {
  const route = routeByPath(cliPath);
  const feature = featureByKey("cli");
  const head = `# ${route?.title ?? "CLI and agent skills"}\n\n${feature.oneLiner}\n\nStatus: ${statusLabel[feature.status]}`;
  const body = cliMarkdown().trim().replace(/^#\s+CLI and agent skills\s*\n+/, "");
  return new Response(`${head}\n\n${body}\n`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
};
