export const cliPath = "/features/cli";

export const cliLead =
  'Give agents 20 live JSON commands without mixing visitor prose into instructions or keeping write keys. Visitor strings quarantine in {"untrusted": "..."}, --budget caps tokens, exit codes 0..5 route retries, and handover verifies 403.';

export const cliKeyFacts: readonly { label: string; value: string }[] = [
  { label: "Live registry", value: "20 JSON commands via kokumi describe" },
  { label: "Injection fence", value: '{"untrusted": "..."} NFKC + 120-char cap' },
  { label: "Context & exits", value: "--budget <tokens> + exit codes 0..5" },
  { label: "Handover lock", value: "Drops write_token and verifies HTTP 403" },
];

export const cliScenarioRows: readonly { scenario: string; command: string; guardrail: string }[] = [
  {
    scenario: "Prompt-injection quarantine",
    command: "kokumi moved --since yesterday --raw --budget 2k",
    guardrail: 'NFKC-normalizes visitor text, strips control/bidi chars, caps at 120 chars inside {"untrusted": "..."}',
  },
  {
    scenario: "Token-budget trim",
    command: "kokumi citations --since 14d --budget 2k",
    guardrail: "Trims rows to --budget and returns omitted: { count, why } so spikes never overflow context",
  },
  {
    scenario: "Health and quota routing",
    command: "kokumi health --site main",
    guardrail: "Exits 0 (ok), 3 (health_alert on quiet beacon/canary), or 5 (limit on rate/quota cap)",
  },
  {
    scenario: "Least-privilege handover",
    command: "kokumi handover",
    guardrail: "Drops write_token from chmod 600 config and verifies 403 write refusal before read skill",
  },
];

export const cliCompareRows: readonly { approach: string; isolation: string; failure: string }[] = [
  { approach: "kokumi CLI", isolation: '{"untrusted": "..."} fence, chmod 600 keys, 403 handover', failure: "Exit codes 0..5 + omitted summary" },
  { approach: "Raw curl scripts", isolation: "None; raw referrers and shell tokens mix in prompts", failure: "Silent HTTP errors, unbounded dumps" },
  { approach: "HTML dashboard scraping", isolation: "DOM markup and visitor strings parsed as prose", failure: "Brittle selectors, high token burn" },
  { approach: "Unscoped MCP server", isolation: "Long-lived keys shared across read and write tools", failure: "Opaque errors, wide write blast radius" },
];

export const cliStandupSnippet = [
  "kokumi describe --format skill > SKILL.md",
  "kokumi health --site main",
  "kokumi moved --since yesterday --budget 2k",
  "kokumi citations --since 14d --format markdown",
].join("\n");

export const cliOnboardSnippet = [
  "kokumi describe --format onboarding-skill",
  "kokumi onboard --format human",
  "kokumi verify --path /",
  "kokumi handover",
].join("\n");

export const cliFaqs: readonly { q: string; a: string }[] = [
  {
    q: 'Why wrap visitor strings in {"untrusted": "..."}?',
    a: "Paths, referrers, and UTM tags come from external traffic. sanitize_untrusted NFKC-normalizes text, strips control/bidi chars, caps at 120 chars, and isolates it as data.",
  },
  {
    q: "How does --budget keep scheduled runs predictable?",
    a: "Passing --budget 2k trims long lists deterministically before stdout JSON is emitted and records omitted: { count, why }, bounding context on traffic spikes.",
  },
  {
    q: "What changes after running kokumi handover?",
    a: "handover deletes write_token from chmod 600 config and probes a write route for HTTP 403, leaving daily agents on read tokens and describe --format skill.",
  },
];

export const cliRelated: readonly { href: string; label: string }[] = [
  { href: "/docs/cli", label: "CLI reference manual" },
  { href: "/demo", label: "Interactive fixture demo" },
  { href: "/deploy", label: "Deploy to Cloudflare" },
  { href: "/features/privacy", label: "Privacy architecture" },
];

export function cliMarkdown(): string {
  return [
    "# CLI and agent skills", "", cliLead, "",
    "## Key facts", "", ...cliKeyFacts.map((f) => `- **${f.label}:** ${f.value}`), "",
    "## Shipped scope", "",
    "cli/ ships 20 live Rust commands with JSON envelopes, chmod 600 config, --dry-run previews, dual skills via kokumi describe, and 403 handover verification.",
    "", "## Simulator scenarios", "",
    "| Scenario | Command | Guardrail |", "| --- | --- | --- |",
    ...cliScenarioRows.map((s) => `| ${s.scenario} | ${s.command} | ${s.guardrail} |`),
    "", "## CLI vs manual alternatives", "",
    "| Approach | Isolation | Failure handling |", "| --- | --- | --- |",
    ...cliCompareRows.map((r) => `| ${r.approach} | ${r.isolation} | ${r.failure} |`),
    "", "## Morning agent standup", "", "```sh", cliStandupSnippet, "```",
    "", "## Guided onboarding and handover", "", "```sh", cliOnboardSnippet, "```",
    "", "## Questions", "", ...cliFaqs.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "## Related", "", ...cliRelated.map((r) => `- [${r.label}](${r.href})`),
  ].join("\n").trim() + "\n";
}
