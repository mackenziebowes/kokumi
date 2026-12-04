import type { APIRoute } from "astro";
import { campaignLinksMarkdown, campaignLinksPath } from "../../content/campaign-links";
import { featureByKey } from "../../content/features";
import { routeByPath } from "../../content/routes";
import { statusLabel } from "../../domain/status";

export const GET: APIRoute = () => {
  const route = routeByPath(campaignLinksPath);
  const feature = featureByKey("campaign-links");
  const head = `# ${route?.title ?? "Campaign links"}\n\n${feature.oneLiner}\n\nStatus: ${statusLabel[feature.status]}`;
  const body = campaignLinksMarkdown().trim().replace(/^#\s+Campaign links\s*\n+/, "");
  return new Response(`${head}\n\n${body}\n`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
};
