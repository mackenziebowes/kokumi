import type { DemoSnapshot } from "../domain/demo-fixture";

export const demoPath = "/demo";
export const demoDescription =
  "Interactive zero-token demo running on a real 14-day mackenziebowes.com fixture: people vs verified agents, top pages, sources, and posts.";

export function demoMarkdown(snap: DemoSnapshot): string {
  const w14 = snap.windows[14];
  const pages = w14.topPages.slice(0, 5).map((p) => `| \`${p.label}\` | ${p.n} |`).join("\n");
  const agents = snap.agents.slice(0, 5).map((a) => `| ${a.operator} | ${a.product} | ${a.band} | ${a.total} |`).join("\n");
  return [
    "Fixture demo (14-day anonymized mackenziebowes.com sample, zero API token in the browser).",
    `## 14-day summary (${w14.since} to ${w14.until})`,
    `- People (page beacon): ${w14.peopleTotal}`,
    `- Verified AI agents (IP-range matched): ${snap.verifiedAgents14d}`,
    `- Claimed AI agents (UA only): ${snap.claimedAgents14d}`,
    `- Unconfirmed browsers at edge: ${snap.unconfirmedBrowsers14d}`,
    "## Top pages (people)",
    "| Path | People |\n| --- | --- |\n" + pages,
    "## Top AI agents (edge)",
    "| Operator | Product | Band | Requests |\n| --- | --- | --- | --- |\n" + agents,
    "## Try it yourself",
    "- [Self-hosting guide](/docs/self-hosting)",
    "- [CLI and agent skills](/docs/cli)",
  ].join("\n\n");
}
