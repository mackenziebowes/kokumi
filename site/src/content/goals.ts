import { buildGoalsWorkbench } from "../domain/goals-workbench";

export const goalsPath = "/features/goals";

export const goalsLead =
  "Register conversion rules for pages, forms, and tools on Worker + D1, strip x-kokumi-goal at the edge, and guard writes with Idempotency-Key.";

export const goalsKeyFacts: readonly { label: string; value: string }[] = [
  { label: "Goal kinds", value: "page_reached, component_submitted, tool_used" },
  { label: "Server header", value: "x-kokumi-goal stripped at edge" },
  { label: "Write safety", value: "Idempotency-Key 200 / 409" },
  { label: "Count endpoints", value: "/views, /components, /tools" },
];

export const goalContractRows: readonly { mode: string; trigger: string; outcome: string }[] = [
  { mode: "page_reached", trigger: "visit.js POST /api/hit on clean /path (no ? or #)", outcome: "views table; GET /api/v1/views; query targets rejected" },
  { mode: "component_submitted", trigger: "window.kokumi.event() or kokumi:event on POST /api/events", outcome: "component_events (kind=submitted); GET /api/v1/components" },
  { mode: "tool_used", trigger: "Worker tool handler logs invocation and x-tool-outcome", outcome: "tool_events table; GET /api/v1/tools" },
  { mode: "x-kokumi-goal", trigger: "Origin sets x-kokumi-goal: name1, name2 on response", outcome: "Stripped at edge; component_events (area=server, section=header)" },
];

export const goalsCliSnippet = [
  "kokumi goal add waitlist_thanks --kind page_reached --target /waitlist/thanks --dry-run",
  "kokumi goal add contact_submitted --kind component_submitted --target contact_submitted --idempotency-key goal-1",
  "kokumi goal add roi_calc --kind tool_used --target roi_calculator",
].join("\n");

export const goalsHeaderSnippet = [
  'return new Response("ok", { headers: { "x-kokumi-goal": "contact_submitted" } });',
  'window.kokumi?.event("contact_submitted", { kind: "submitted" });',
].join("\n");

export const goalsApiSnippet = [
  'curl -sS -X POST "https://example.com/api/v1/goals" -H "Authorization: Bearer $WRITE_TOKEN" \\',
  '  -H "Idempotency-Key: kkm-goal-1" -H "Content-Type: application/json" \\',
  '  -d \'{"name":"contact_submitted","kind":"component_submitted","target":"contact_submitted"}\'',
  'curl -sS -H "Authorization: Bearer $READ_TOKEN" "https://example.com/api/v1/goals"',
  'curl -sS -H "Authorization: Bearer $READ_TOKEN" "https://example.com/api/v1/components?days=7"',
  'curl -sS -H "Authorization: Bearer $READ_TOKEN" "https://example.com/api/v1/tools?days=7"',
].join("\n");

export const goalsFaqs: readonly { q: string; a: string }[] = [
  {
    q: "Why does page_reached reject ?sent=1 or #thanks targets?",
    a: "src/page.rs strips query strings and fragments before writing views. Use /contact/thanks, component_submitted, or x-kokumi-goal.",
  },
  {
    q: "Does GET /api/v1/goals return conversion counts or joins?",
    a: "GET /api/v1/goals lists rules. Read counts from /api/v1/components, /tools, and /views; same-day entry-path joins sit on Tier 4.",
  },
  {
    q: "How does Idempotency-Key protect goal retries?",
    a: "Writes save JSON in D1 idempotency_keys per route: replays return 200 (x-idempotent-replay: true); cross-route reuse returns 409.",
  },
];

export const goalsRelated: readonly { href: string; label: string }[] = [
  { href: "/demo", label: "Interactive fixture demo" },
  { href: "/features/campaign-links", label: "Campaign links" },
  { href: "/docs/cli", label: "Agent CLI and skills" },
  { href: "/features/privacy", label: "Privacy architecture" },
];

export function goalsMarkdown(): string {
  const wb = buildGoalsWorkbench();
  return [
    "# Goals", "", goalsLead, "",
    "## Key facts", "", ...goalsKeyFacts.map((f) => `- **${f.label}:** ${f.value}`), "",
    "## Shipped scope", "",
    "POST/GET /api/v1/goals registers and lists goal rules with Idempotency-Key protection. x-kokumi-goal strips the header at the edge and records component_events. GET /api/v1/components and /tools report counts; same-day entry-path joins sit on Tier 4.",
    "", "## Preset goal contracts", "",
    "| Preset | Name | Kind | Target | Capture |", "| --- | --- | --- | --- | --- |",
    ...wb.presets.map((p) => `| ${p.label} | ${p.name} | ${p.kind} | ${p.target} | ${p.capture} |`),
    "", "## Goal contract and capture modes", "",
    "| Mode | Trigger | Outcome |", "| --- | --- | --- |",
    ...goalContractRows.map((r) => `| ${r.mode} | ${r.trigger} | ${r.outcome} |`),
    "", "## CLI workflow", "", "```sh", goalsCliSnippet, "```",
    "", "## Server header and client event", "", "```js", goalsHeaderSnippet, "```",
    "", "## Read and Write API", "", "```sh", goalsApiSnippet, "```",
    "", "## Questions", "", ...goalsFaqs.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "## Related", "", ...goalsRelated.map((r) => `- [${r.label}](${r.href})`),
  ].join("\n").trim() + "\n";
}
