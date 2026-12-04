import { cliCommandCount } from "./codex-cli-commands";

export const developersPath = "/solutions/developers";
export const developersTitle = "Developers";

export const developersLead =
  `MIT Rust Worker + 15-table D1 on your Cloudflare account with 14 GET / 3 POST /api/v1/* routes and ${cliCommandCount} CLI commands. Server-rendered dashboard/ keeps tokens out of browser JS while edge guards stop staging writes and quota spikes.`;

export const developersKeyFacts: readonly { label: string; value: string }[] = [
  { label: "Runtime", value: "MIT Rust Worker + server-rendered dashboard/" },
  { label: "API & Storage", value: "14 GET + 3 POST /api/v1/*, 15 D1 tables" },
  { label: "CLI & Agents", value: `${cliCommandCount} cmds, --budget, 403 handover` },
  { label: "Privacy & Guardrails", value: "No cookies, RAW_IP_OPT_IN=false, host_guard, 75%/95%" },
];

export const developersCompareRows: readonly { stack: string; runtime: string; boundary: string }[] = [
  { stack: "Kokumi (Worker + D1)", runtime: "MIT Rust Worker + 15 D1 tables", boundary: "Single-site; multi-site planned" },
  { stack: "DIY Postgres / ClickHouse", runtime: "Custom ingest + own DB", boundary: "Build bot checks, salts, ops" },
  { stack: "Cloudflare Web Analytics", runtime: "Managed beacon, no Worker", boundary: "No D1 SQL, /api/v1/*, or CLI" },
  { stack: "Google Analytics 4", runtime: "3rd-party JS + remote UI", boundary: "Vendor data, consent, sampling" },
];

export const developersBoundaryRows: readonly { capability: string; state: string; detail: string }[] = [
  { capability: "Edge classify + 14 GET / 3 POST", state: "Live", detail: "classify.rs, read.rs, write.rs, 15 tables" },
  { capability: "CLI + handover + host_guard", state: "Live", detail: `${cliCommandCount} cmds, 403 check, x-kokumi-dry-run` },
  { capability: "Read time & scroll depth", state: "Partial", detail: "visible_ms/deepest_scroll on views; no summary" },
  { capability: "Multi-site fleet", state: "Planned", detail: "1 Worker + D1 per site; multi-site queued" },
  { capability: "Share-links, digest, deploy", state: "Planned", detail: "share-links, digest, one-click deploy, hosted" },
];

export const developersDeploySnippet = `cargo build --manifest-path cli/Cargo.toml --release
kokumi onboard --format human
kokumi verify --path /
kokumi handover`;

export const developersApiSnippet = `curl -sH "Authorization: Bearer $TOKEN" "$URL/api/v1/counts?days=7"
curl -sH "Authorization: Bearer $TOKEN" "$URL/api/v1/health"
curl -iX POST -H "Authorization: Bearer $TOKEN" "$URL/api/v1/goals"
kokumi privacy --table`;

export const developersFaqs: readonly { q: string; a: string }[] = [
  { q: "How does dashboard/ isolate tokens?", a: "dashboard/ fetches /api/v1/* server-side and renders HTML, keeping tokens in Worker secrets." },
  { q: "When does x-kokumi-dry-run trigger?", a: "With CANONICAL_HOST set, src/host_guard.rs checks Origin/Referer/host (minus www.) and skips D1 off-host." },
  { q: "How do src/limits.rs quotas work?", a: "limits.rs checks D1 writes, storage, and requests against free caps: NearLimit 75%, LimitReached 95%." },
];

export const developersRelated: readonly { href: string; label: string }[] = [
  { href: "/docs/quickstart", label: "Quickstart" },
  { href: "/docs/api", label: "API reference" },
  { href: "/features/cli", label: "CLI and agent skills" },
  { href: "/demo", label: "Fixture demo" },
];

const manifest = [
  "- **14 GET /api/v1/* (src/read.rs):** counts, campaigns, citations, hits, internal, views, links, components, tools, geo, goals, posts, privacy, health",
  "- **3 POST /api/v1/* (src/write.rs):** goals, import, campaigns",
  "- **15 D1 tables (schema.sql):** hits, internal_hits, visits, views, component_events, tool_events, posts, api_tokens, api_audit_log, geo_hits, goals, idempotency_keys, leads, campaign_links, campaign_hits",
];

const tbl = <T>(h: string, rows: readonly T[], fmt: (r: T) => string) => [h, "| --- | --- | --- |", ...rows.map(fmt)];

export function developersMarkdown(): string {
  return [
    `# ${developersTitle}`, "", developersLead, "",
    "## Key facts", "", ...developersKeyFacts.map((f) => `- **${f.label}:** ${f.value}`), "",
    "## API and schema manifest", "", ...manifest, "",
    "## Stack comparison", "", ...tbl("| Stack | Runtime | Boundary |", developersCompareRows, (r) => `| ${r.stack} | ${r.runtime} | ${r.boundary} |`), "",
    "## Shipped vs planned architecture", "", ...tbl("| Capability | State | Detail |", developersBoundaryRows, (b) => `| ${b.capability} | ${b.state} | ${b.detail} |`), "",
    "## Deploy and verify", "", "```sh", developersDeploySnippet, "```", "",
    "## Read API and token scopes", "", "```sh", developersApiSnippet, "```", "",
    "## Questions", "", ...developersFaqs.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "## Related", "", ...developersRelated.map((r) => `- [${r.label}](${r.href})`),
  ].join("\n").trim() + "\n";
}
