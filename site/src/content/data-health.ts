import { buildDataHealthWorkbench } from "../domain/data-health-workbench";

export const dataHealthPath = "/features/data-health";

export const dataHealthLead =
  "Catch broken script tags, classifier drift, and Cloudflare free-plan limits before charts go dark. Edge browser hits expose a Nov 25 outage while quiet Sundays stay calm on Exit 0.";

export const dataHealthKeyFacts: readonly { label: string; value: string }[] = [
  { label: "Outage vs. quiet", value: "Edge hits > 0 with 0 beacons triggers Exit 3" },
  { label: "Cost guardrails", value: "Exit 5 at 75% (warn) and 95% (limit) of 100k D1 writes" },
  { label: "Canary vectors", value: "5 classifier checks per /api/v1/health call" },
  { label: "Post-deploy check", value: "kokumi verify --path / checks live edge + D1" },
];

export const dataHealthContractRows: readonly { condition: string; state: string; exit: string; banner: string }[] = [
  { condition: "D1 writes >= 95% or >= 75% of 100k/day", state: "limit_exhausted / near_limit", exit: "5 (limit)", banner: "alert (>=95%) / warn (75..94%)" },
  { condition: "Worker isolate dropped >= 1 D1 write", state: "write_drop_detected", exit: "3 (health_alert)", banner: "alert" },
  { condition: "Any of 5 classifier canary vectors fail", state: "canary_drift", exit: "3 (health_alert)", banner: "alert" },
  { condition: "0 or >24h stale beacons with edge hits > 0 vs 0", state: "no_beacons / stale_beacon vs quiet_site", exit: "3 / 0", banner: "alert / ok" },
  { condition: "Fresh beacon, canary 5/5, quotas < 75%", state: "healthy (or truncated_data at 5k cap)", exit: "0 (ok)", banner: "ok" },
];

export const dataHealthCliSnippet = [
  "kokumi health --site main",
  "kokumi verify --path /",
  "kokumi health --site main --stale-hours 12",
].join("\n");

export const dataHealthApiSnippet = [
  'curl -sS -H "Authorization: Bearer $READ_TOKEN" "https://example.com/api/v1/health"',
  'curl -sS -H "Authorization: Bearer $READ_TOKEN" "https://example.com/api/v1/counts?days=1"',
  'curl -sS -H "Authorization: Bearer $READ_TOKEN" "https://example.com/api/v1/views?days=1"',
].join("\n");

export const dataHealthFaqs: readonly { q: string; a: string }[] = [
  {
    q: "How does Kokumi tell a broken script tag apart from a quiet Sunday?",
    a: "Edge counts still record unconfirmed-browser hits when visit.js is missing or blocked. When edge hits > 0 and page beacons are 0 or > 24h stale, kokumi health exits 3; when both are 0, it returns quiet_site on Exit 0.",
  },
  {
    q: "Will Kokumi auto-upgrade my Cloudflare Workers or D1 plan at 95%?",
    a: "Never. Free-plan limits (100k D1 writes/day, 100k Worker requests/day, 524,288,000 bytes storage) warn at 75% on the dashboard and return Exit 5 in the CLI so cron jobs halt cleanly.",
  },
  {
    q: "Does Kokumi send Slack or email push digests on health alerts?",
    a: "Slack and email push digests sit on /features/digest. Today, GET /api/v1/health, the Dashboard status banner, and kokumi health Exit 3/5 power cron scripts and scheduled agent checks.",
  },
];

export const dataHealthRelated: readonly { href: string; label: string }[] = [
  { href: "/demo", label: "Interactive fixture demo" },
  { href: "/features/cli", label: "CLI and agent skills" },
  { href: "/docs/cli", label: "CLI reference manual" },
  { href: "/features/digest", label: "What moved digest" },
];

export function dataHealthMarkdown(): string {
  const wb = buildDataHealthWorkbench();
  return [
    "# Data health alerts", "", dataHealthLead, "",
    "## Key facts", "", ...dataHealthKeyFacts.map((f) => `- **${f.label}:** ${f.value}`), "",
    "## Shipped scope", "",
    "GET /api/v1/health runs 5 classifier canary vectors and Cloudflare free-plan quota gauges. Dashboard shows ok/warn/alert banners, while kokumi health evaluates limits, write drops, canary drift, and edge-vs-beacon freshness with Exit 0, 3, and 5.",
    "", "## Simulator presets", "",
    "| Preset | Badge | Edge hits | Recent views | D1 writes | Canary |", "| --- | --- | --- | --- | --- | --- |",
    ...wb.presets.map((p) => {
      const i = p.input;
      return `| ${p.label} | ${p.badge} | ${i.browserEdgeHits} | ${i.recentViews} | ${i.d1WritesPct}% | ${i.canaryOk ? "5/5" : "fail"} |`;
    }),
    "", "## Precedence and failure contract", "",
    "| Condition | State | CLI exit | Dashboard banner |", "| --- | --- | --- | --- |",
    ...dataHealthContractRows.map((r) => `| ${r.condition} | ${r.state} | ${r.exit} | ${r.banner} |`),
    "", "## CLI and post-deploy check", "", "```sh", dataHealthCliSnippet, "```",
    "", "## Read API health endpoint", "", "```sh", dataHealthApiSnippet, "```",
    "", "## Questions", "", ...dataHealthFaqs.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "## Related", "", ...dataHealthRelated.map((r) => `- [${r.label}](${r.href})`),
  ].join("\n").trim() + "\n";
}
