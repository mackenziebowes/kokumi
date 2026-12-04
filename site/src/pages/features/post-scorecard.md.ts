import type { APIRoute } from "astro";
import { featureByKey } from "../../content/features";
import { postScorecardMarkdown, postScorecardPath } from "../../content/post-scorecard";
import { routeByPath } from "../../content/routes";
import { statusLabel } from "../../domain/status";

export const GET: APIRoute = () => {
  const route = routeByPath(postScorecardPath);
  const feature = featureByKey("post-scorecard");
  const head = `# ${route?.title ?? "Post scorecard"}\n\n${feature.oneLiner}\n\nStatus: ${statusLabel[feature.status]}`;
  const body = postScorecardMarkdown().trim().replace(/^#\s+Post scorecard\s*\n+/, "");
  return new Response(`${head}\n\n${body}\n`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
};
