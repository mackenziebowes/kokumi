import { buildJourneysWorkbench } from "../domain/journeys-trace";

export const journeysPath = "/features/journeys";

export const journeysLead =
  "Audit page-to-page Referer paths in internal_hits, per-view link:/<path> clicks in component_events, and x-tool-outcome verdicts in tool_events without cookies or replay bloat.";

export const journeysKeyFacts: readonly { label: string; value: string }[] = [
  { label: "Edge Referer flows", value: "GET /api/v1/internal?days=7, zero JS/cookies, www./query stripped, 50k cap" },
  { label: "Per-link area CTR", value: "GET /api/v1/links?day=YYYY-MM-DD, link:/<path> rows with view, area, kind" },
  { label: "Tool outcome proxy", value: "GET /api/v1/tools?days=7 strips x-tool-outcome before client response, logs below_fix" },
  { label: "Current scope", value: "Read API JSON routes only today; no kokumi journeys CLI command or dashboard flow graph yet" },
];

export const journeysContractRows: readonly { plane: string; endpoint: string; table: string; detail: string }[] = [
  { plane: "Edge Referer flows", endpoint: "GET /api/v1/internal", table: "internal_hits", detail: "Same-site Page Referer hops with www./query stripped; 50k cap." },
  { plane: "Per-view link clicks", endpoint: "GET /api/v1/links", table: "component_events", detail: "Requires day=YYYY-MM-DD; link:/<path> rows with view, area, kind, n (50k cap)." },
  { plane: "Component telemetry", endpoint: "GET /api/v1/components", table: "component_events", detail: "Aggregates distinct views, section, sum n, and ms per day." },
  { plane: "Tool outcome proxy", endpoint: "GET /api/v1/tools", table: "tool_events", detail: "Strips x-tool-outcome before response; logs verdict and below_fix." },
  { plane: "Beacon events", endpoint: "POST /api/events", table: "component_events", detail: "visit.js emits data-kokumi-event on load vs window.kokumi?.event(...) on click." },
];

export const journeysInstrumentSnippet = [
  '<a href="/deploy" data-kokumi-event="link:/deploy" data-kokumi-area="prose" data-kokumi-kind="seen">Deploy</a>',
  'window.kokumi?.event("link:/deploy", { kind: "clicked", area: "prose" });',
].join("\n");

export const journeysApiSnippet = [
  'curl -sS -H "Authorization: Bearer $READ_TOKEN" "https://example.com/api/v1/internal?days=7"',
  'curl -sS -H "Authorization: Bearer $READ_TOKEN" "https://example.com/api/v1/links?day=2026-12-01"',
  'curl -sS -H "Authorization: Bearer $READ_TOKEN" "https://example.com/api/v1/tools?days=7"',
].join("\n");

export const journeysFaqs: readonly { q: string; a: string }[] = [
  {
    q: "How does /api/v1/links separate crawler fetches from human clicks?",
    a: "Rows keep the per-pageview view UUID with kind (seen vs. clicked) and area. Crawlers skip visit.js, and seen loads without clicked stay unclicked.",
  },
  {
    q: "Why is day=YYYY-MM-DD required on /links and x-tool-outcome stripped?",
    a: "day=YYYY-MM-DD bounds component_events to one America/Vancouver day under the 50k cap. Stripping x-tool-outcome stops verdicts and below_fix data reaching clients.",
  },
  {
    q: "Is there a kokumi journeys CLI command or dashboard flow chart yet?",
    a: "No. internal_hits, link:/<path> component_events, and tool_events ship on Read API JSON routes without a kokumi journeys CLI command or Sankey graph.",
  },
];

export const journeysRelated: readonly { href: string; label: string }[] = [
  { href: "/demo", label: "Interactive fixture demo" },
  { href: "/docs/api", label: "API reference manual" },
  { href: "/features/goals", label: "Goals and conversions" },
  { href: "/features/privacy", label: "Privacy architecture" },
];

export function journeysMarkdown(): string {
  const wb = buildJourneysWorkbench();
  return [
    "# Page to page clicks and tool use", "", journeysLead, "",
    "## Key facts", "", ...journeysKeyFacts.map((f) => `- **${f.label}:** ${f.value}`), "",
    "## Shipped scope", "",
    "GET /api/v1/internal, /links, /components, and /tools read internal_hits, component_events, and tool_events behind a read token; no kokumi journeys CLI or Sankey chart yet.",
    "", "## Simulator presets", "",
    "| Preset | Flow | Area | Badge | Summary |", "| --- | --- | --- | --- | --- |",
    ...wb.presets.map((p) => `| ${p.label} | ${p.fromPath} -> ${p.targetPath} | ${p.area} | ${p.badge} | ${p.summary} |`),
    "", "## Three-plane journey contract", "",
    "| Plane | Endpoint | Table | Detail |", "| --- | --- | --- | --- |",
    ...journeysContractRows.map((r) => `| ${r.plane} | ${r.endpoint} | ${r.table} | ${r.detail} |`),
    "", "## Link instrumentation", "", "```html", journeysInstrumentSnippet, "```",
    "", "## Read API queries", "", "```sh", journeysApiSnippet, "```",
    "", "## Questions", "", ...journeysFaqs.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "## Related", "", ...journeysRelated.map((r) => `- [${r.label}](${r.href})`),
  ].join("\n").trim() + "\n";
}
