import type { Route } from "../domain/route";
import { statusLabel } from "../domain/status";
import { featureByKey } from "./features";
import { homeMarkdown } from "./home-markdown";
import { pageCopyFor } from "./page-copy";
import { childrenOf, indexableRoutes, routeByPath } from "./routes";

function featureLine(route: Route): string {
  if (!route.feature) return "";
  const feature = featureByKey(route.feature);
  return `${feature.oneLiner}\n\nStatus: ${statusLabel[feature.status]}\n`;
}

export function markdownFor(path: string): string {
  const route = routeByPath(path);
  if (!route) return "";
  const lines = path === "/" ? [homeMarkdown(), ""] : [`# ${route.title}`, "", featureLine(route)];
  const copy = pageCopyFor(route.path);
  if (copy) {
    lines.push(copy.lead, "");
    for (const section of copy.sections) {
      lines.push(`## ${section.heading}`, "", section.body, "");
      if (section.bullets?.length) {
        for (const bullet of section.bullets) lines.push(`- ${bullet}`);
        lines.push("");
      }
      if (section.code) {
        lines.push(`\`\`\`${section.code.lang}`, section.code.snippet, "```", "");
      }
    }
  }
  const children = childrenOf(route.path);
  if (children.length) {
    lines.push("## Routes", "");
    for (const child of children) lines.push(`- [${child.title}](${child.path})`);
  }
  return `${lines.filter((line, index, all) => line !== "" || all[index - 1] !== "").join("\n").trim()}\n`;
}

export function llmsText(): string {
  const lines = [
    "# Kokumi",
    "",
    "Counts visits to pages, markdown twins and llms.txt at Cloudflare's edge.",
    "",
    "## Pages",
    "",
  ];
  for (const route of indexableRoutes()) {
    const feature = route.feature ? featureByKey(route.feature) : undefined;
    const note = feature ? `: ${feature.oneLiner}` : "";
    lines.push(`- [${route.title}](${route.path})${note}`);
  }
  return `${lines.join("\n")}\n`;
}

export function sitemapXml(origin: string): string {
  const urls = indexableRoutes().map((route) => `  <url><loc>${origin}${route.path}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function rssXml(title: string, path: string, origin: string): string {
  return `<?xml version="1.0" encoding="utf-8"?>\n<rss version="2.0">\n<channel>\n<title>${title}</title>\n<link>${origin}${path}</link>\n<description></description>\n</channel>\n</rss>\n`;
}
