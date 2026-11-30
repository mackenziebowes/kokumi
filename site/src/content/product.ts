import { featureGroups, type FeatureGroup } from "../domain/feature";
import { statusLabel } from "../domain/status";
import { features, groupLabel } from "./features";
import { childrenOf } from "./routes";

export const productPath = "/product";

export const productDescription =
  "Every Kokumi feature, with the status it has today. People and AI agents are counted at your Cloudflare edge.";

export const productLead = [
  "Kokumi is the analytics you read. It counts people and AI agents at the Cloudflare edge, on the account you deploy it to.",
  "This page is the whole product. Each block is one feature from the registry, and the badge is that feature's status. The same badge is used everywhere else on the site.",
  "The line under the name says what the feature is for. The note under that says what exists today. A Planned badge means it is not shipped.",
];

export const groupIntro: Record<FeatureGroup, string> = {
  see: "What reached the site: people, agents, and requests a page script never sees.",
  know: "Whether a post, a link, or an action on the site amounted to anything. The post scorecard is in progress, and it does not learn posts by crawling a sitemap.",
  "plug-in": "How you read the rows, and how a site is run. Use only what the badge marks Live.",
};

export const architecture = {
  title: "How a request is counted",
  intro:
    "Collection runs on your Cloudflare account. The Worker is Rust. The database is D1. Hosted Kokumi does not exist, so there is nothing to log into.",
  flow: [
    ["Page, .md, or llms.txt", "Worker", "D1 edge row"],
    ["Page script", "Beacon", "D1 reader row"],
    ["D1", "Read API", "Local dashboard, not deployed"],
  ],
  steps: [
    {
      title: "The edge",
      body: "A request for a page, a markdown twin (.md), or llms.txt hits the Worker. The Worker counts that request, then serves the file.",
    },
    {
      title: "Who asked",
      body: "The caller is labeled verified agent, claimed agent, unconfirmed browser, or unrecognised. Verified means the IP is on the operator's published list. The user-agent string alone does not verify anyone. The edge row keeps no IP, no user-agent text, no cookie, and no id.",
    },
    {
      title: "People",
      body: "A page script sends a beacon when JavaScript runs. That beacon is the person count. The reader row keeps the IP, a salted visitor key, rough location, network, and device class. A reader can be forgotten. Whether that storage needs a consent banner is not decided.",
    },
    {
      title: "One site, one database",
      body: "Edge counts and reader views are written to D1. Today that is one Worker, one database, and one read token per site.",
    },
    {
      title: "The read API",
      body: "JSON routes return counts, hits, views, links, internal clicks, and tools to a caller that sends the read token. The dashboard that draws those totals is a local spike. It is not deployed, and the token stays off the page.",
    },
  ],
};

export function productMarkdown(): string {
  const lines = ["# Product", ""];
  for (const paragraph of productLead) lines.push(paragraph, "");
  for (const group of featureGroups) {
    lines.push(`## ${groupLabel[group]}`, "", groupIntro[group], "");
    for (const item of features) {
      if (item.group !== group) continue;
      lines.push(`### ${item.name}`, "", `Status: ${statusLabel[item.status]}`, "", item.oneLiner, "", item.statusNote, "");
      if (item.prUrl) lines.push(item.prUrl, "");
    }
  }
  lines.push(`## ${architecture.title}`, "", architecture.intro, "");
  for (const row of architecture.flow) lines.push(row.join(" → "));
  lines.push("");
  for (const step of architecture.steps) lines.push(`- ${step.title}. ${step.body}`);
  lines.push("", "## Routes", "");
  for (const child of childrenOf(productPath)) lines.push(`- [${child.title}](${child.path})`);
  return `${lines.join("\n").trim()}\n`;
}
