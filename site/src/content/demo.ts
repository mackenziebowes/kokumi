import type { DemoSnapshot } from "../domain/demo-fixture";
import { computeWindowStats, deriveDemoWhatMoved } from "../domain/demo-observatory";
import type { Checkpoint } from "../domain/demo-posts";

export const demoPath = "/demo";
export const demoDescription =
  "Interactive zero-token demo running on a real 14-day mackenziebowes.com fixture: people vs verified agents, top pages, sources, and posts.";

function formatCheckpoint(cp: Checkpoint): string {
  switch (cp.state) {
    case "undated":
      return "undated";
    case "outside":
      return cp.relation === "pending" ? `pending (${cp.day})` : `before (${cp.day})`;
    case "counted":
      return `${cp.people} (${cp.day})`;
    default:
      throw new Error(`Unhandled checkpoint: ${JSON.stringify(cp)}`);
  }
}

export function demoMarkdown(snap: DemoSnapshot): string {
  const w14 = snap.windows[14];
  const stats = computeWindowStats(w14);
  const moved = deriveDemoWhatMoved(snap, 14)
    .map((m) => `- **${m.kicker}:** ${m.label} (${m.detail})`)
    .join("\n");
  const pages = w14.topPages.slice(0, 5).map((p) => `| \`${p.label}\` | ${p.n} |`).join("\n");
  const agents = snap.agents
    .map((a) => `| ${a.operator} | ${a.product} | ${a.band} | ${a.pageHits} | ${a.twinHits + a.llmsHits} | ${a.total} |`)
    .join("\n");
  const posts = snap.posts
    .map((p) => `| \`${p.path}\` | ${p.label} | ${formatCheckpoint(p.day1)} | ${formatCheckpoint(p.day7)} | ${formatCheckpoint(p.day30)} | ${p.people14d} |`)
    .join("\n");

  return [
    "Fixture demo (14-day anonymized mackenziebowes.com sample, zero API token in the browser).",
    `## Verified signal (${w14.since} to ${w14.until})`,
    `- People (page beacon): ${w14.peopleTotal}`,
    `- Completed-day median (${stats.completedCount} full UTC days, excluding partial ${stats.partialDay}): ${stats.median}/day`,
    `- Completed-day peak: ${stats.peakDay} (${stats.peakCount} people, +${stats.peakDeltaPct}% vs median)`,
    `- IP-Verified AI agents (published operator CIDR): ${snap.verifiedAgents14d}`,
    "## Quarantined edge noise (excluded from primary totals)",
    `- Unconfirmed browsers at edge: ${snap.unconfirmedBrowsers14d} (no beacon session; excluded so bots cannot inflate reader counts)`,
    `- Claimed AI agents (User-Agent string only): ${snap.claimedAgents14d} (kept separate from IP-verified operators)`,
    "## What moved (14d)",
    moved,
    "## Post scorecards (Day 1 / Day 7 / Day 30)",
    "| Path | Label | Day 1 | Day 7 | Day 30 | 14d |\n| --- | --- | --- | --- | --- | --- |\n" + posts,
    "## Top pages (people)",
    "| Path | People |\n| --- | --- |\n" + pages,
    "## AI agents by verification band (14d edge)",
    "| Operator | Product | Band | .html | .md / llms.txt | Total |\n| --- | --- | --- | --- | --- | --- |\n" + agents,
    "## Shipped CLI commands",
    "- `kokumi moved --since 7d --budget 2k`",
    "- `kokumi agents --cited --since 14d`",
    "- `kokumi privacy --format json`",
    "- `kokumi health --site main`",
    "## Try it yourself",
    "- [Self-hosting guide](/docs/self-hosting)",
    "- [CLI and agent skills](/docs/cli)",
  ].join("\n\n");
}
