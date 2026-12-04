import { buildScorecardWorkbench, type WorkbenchCheckpoint } from "../domain/post-scorecard-workbench";

export const postScorecardPath = "/features/post-scorecard";

export const postScorecardLead =
  "Measure every post, product, or offer on Day 1, Day 7, and Day 30 against your site's completed-day median instead of raw totals. Opt-in kokumi:* meta tags flow via POST /api/hit into GET /api/v1/posts, scored live by kokumi post and the MIT dashboard.";

export const postScorecardKeyFacts: readonly { label: string; value: string }[] = [
  { label: "Checkpoints", value: "Day 1 (+0d), Day 7 (+6d), Day 30 (+29d)" },
  { label: "Baseline", value: "Completed-day site median" },
  { label: "Opt-in labels", value: "post, product, offer" },
  { label: "States", value: "counted, pending, outside, undated" },
];

export const checkpointContractRows: readonly { state: string; meaning: string; display: string }[] = [
  { state: "counted", meaning: "Checkpoint day is inside the counts window and before today.", display: "People count and signed % vs median" },
  { state: "pending", meaning: "Checkpoint day is today or in the future.", display: "pending with target checkpoint date" },
  { state: "outside", meaning: "Checkpoint day predates the fetched counts window.", display: "outside with historical date" },
  { state: "undated", meaning: "Metadata present without a valid kokumi:publishedAt timestamp.", display: "undated (never guessed)" },
];

export const postScorecardMetaSnippet = [
  '<meta name="kokumi:label" content="post">',
  '<meta name="kokumi:publishedAt" content="2026-11-22T17:00:00.000Z">',
  '<meta name="kokumi:title" content="Beacon health">',
].join("\n");

export const postScorecardCliSnippet = [
  "kokumi post /research/beacon-health --site main",
  'curl -sS -H "Authorization: Bearer $READ_TOKEN" "https://example.com/api/v1/posts?label=post"',
].join("\n");

export const postScorecardFaqs: readonly { q: string; a: string }[] = [
  {
    q: "Why compare checkpoints to the site daily median instead of cumulative totals?",
    a: "Multi-week totals favor older posts and hide whether a launch beat a typical day. Scoring Day 1, Day 7, and Day 30 against the completed-day median puts every post on one scale without averaging partial today.",
  },
  {
    q: "How does a URL enter GET /api/v1/posts?",
    a: "Only via opt-in HTML metadata. Add kokumi:label (post, product, or offer) or kokumi:publishedAt meta tags and visit.js sends them on POST /api/hit. Kokumi never crawls sitemaps or infers posts from URL prefixes.",
  },
  {
    q: "Why do checkpoints say pending, outside, or undated?",
    a: "Kokumi never extrapolates immature windows or guesses missing timestamps. Future or same-day checkpoints show pending, dates older than the counts span show outside, and pages lacking kokumi:publishedAt show undated.",
  },
];

export const postScorecardRelated: readonly { href: string; label: string }[] = [
  { href: "/demo", label: "Interactive fixture demo" },
  { href: "/docs/cli", label: "Agent CLI and skills" },
  { href: "/features/campaign-links", label: "Campaign links" },
  { href: "/features/dashboard", label: "Local-first MIT dashboard" },
];

function fmtCell(cp: WorkbenchCheckpoint): string {
  if (cp.state === "counted") {
    const p = cp.changePct ?? 0;
    return `${cp.people} (${p >= 0 ? `+${p}` : p}%)`;
  }
  return cp.state === "undated" ? "undated" : `${cp.state} (${cp.day})`;
}

export function postScorecardMarkdown(): string {
  const wb = buildScorecardWorkbench();
  const realPosts = wb.entries.filter((e) => !e.isExample);
  const lines = [
    "# Post scorecard",
    "",
    postScorecardLead,
    "",
    "## Key facts",
    "",
    ...postScorecardKeyFacts.map((f) => `- **${f.label}:** ${f.value}`),
    "",
    `## Live 5-post fixture scorecard (${wb.from} to ${wb.until}, median ${wb.siteDailyMedian}/day)`,
    "",
    "| Path | Label | Published | 14d people | Day 1 | Day 7 | Day 30 |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...realPosts.map((e) => `| ${e.path} | ${e.label} | ${e.publishedAt || "undated"} | ${e.people14d} | ${fmtCell(e.checkpoints[0])} | ${fmtCell(e.checkpoints[1])} | ${fmtCell(e.checkpoints[2])} |`),
    "",
    "## Checkpoint states",
    "",
    "| State | Meaning | Display |",
    "| --- | --- | --- |",
    ...checkpointContractRows.map((r) => `| ${r.state} | ${r.meaning} | ${r.display} |`),
    "",
    "## Opt-in HTML meta tags",
    "",
    "```html",
    postScorecardMetaSnippet,
    "```",
    "",
    "## CLI and Read API",
    "",
    "```sh",
    postScorecardCliSnippet,
    "```",
    "",
    "## Questions",
    "",
    ...postScorecardFaqs.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "## Related",
    "",
    ...postScorecardRelated.map((r) => `- [${r.label}](${r.href})`),
  ];
  return `${lines.join("\n").trim()}\n`;
}
