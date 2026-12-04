import { buildImportWorkbench } from "../domain/import-workbench";

export const importPath = "/features/import";

export const importLead =
  "Normalize Umami and Plausible CSV or JSON exports locally, verify schemas and batch counts with --dry-run, and upsert 500-row batches into Cloudflare D1 with Idempotency-Key guards.";

export const importKeyFacts: readonly { label: string; value: string }[] = [
  { label: "Sources", value: "Umami and Plausible CSV or JSON" },
  { label: "Dry-run check", value: "--dry-run validates schema and batch count before writing" },
  { label: "Batch size", value: "500 rows per POST /api/v1/import call with <idem>-<idx>" },
  { label: "Token scope", value: "Temporary write token, revoked on kokumi handover" },
];

export const importContractRows: readonly { rule: string; detail: string; guarantee: string }[] = [
  {
    rule: "Field normalization",
    detail: "created_at/date -> YYYY-MM-DD, strip ?/#, prepend /, max 200 chars, strip https:///www., n > 0",
    guarantee: "Clean paths and hosts in D1",
  },
  {
    rule: "500-row batch chunking",
    detail: "Chunks exports into <idem>-0, <idem>-1; Worker returns HTTP 400 if batch > 500 rows",
    guarantee: "Bounded Worker and D1 writes",
  },
  {
    rule: "Replay-safe retries",
    detail: "Same Idempotency-Key replays cached 200 (x-idempotent-replay: true); new keys add via ON CONFLICT(day, path, ref, referrer_host) DO UPDATE SET n = n + excluded.n",
    guarantee: "No double-counting on batch retry",
  },
  {
    rule: "Preflight --dry-run",
    detail: "Exits 0 with row/batch counts, or exit 2 (import_schema_error) without network calls",
    guarantee: "Zero remote mutations on drift",
  },
  {
    rule: "Scoped write token",
    detail: "Temporary write token during kokumi onboard; kokumi handover revokes the write row after import",
    guarantee: "Daily agent reads stay read-only",
  },
];

export const importCliSnippet = [
  "kokumi import umami --file umami-export.csv --dry-run",
  "kokumi import umami --file umami-export.csv --write-token-env KOKUMI_WRITE_TOKEN",
  "kokumi handover",
].join("\n");

export const importApiSnippet = [
  'curl -sS -X POST "https://example.com/api/v1/import" \\',
  '  -H "Authorization: Bearer $WRITE_TOKEN" -H "Idempotency-Key: import-20261204-01-0" \\',
  '  -H "Content-Type: application/json" \\',
  '  -d \'{"source":"umami","rows":[{"day":"2026-11-28","path":"/blog/hi","ref_tag":"","referrer_host":"google.com","n":14}]}\'',
].join("\n");

export const importFaqs: readonly { q: string; a: string }[] = [
  {
    q: "What happens if a batch fails mid-import and I retry?",
    a: "Completed batches replay their cached 200 response with x-idempotent-replay: true when retried with the same Idempotency-Key. Always reuse the failed batch key rather than generating a fresh key, because a new key runs ON CONFLICT DO UPDATE SET n = n + excluded.n and adds excluded.n again.",
  },
  {
    q: "Which Umami and Plausible columns and JSON fields are accepted?",
    a: "day/date/created_at for dates, path/url_path/page/url for paths, n/visitors/pageviews/views/count for counts, referrer_host/referrer_domain/referrer_source/referrer for hosts, and ref_tag/utm_source/ref for tags.",
  },
  {
    q: "Does Kokumi need a long-lived admin or write token after switching?",
    a: "No. Use a scoped write token for import and goal add, then revoke that write row on kokumi handover so daily reads stay read-only.",
  },
];

export const importRelated: readonly { href: string; label: string }[] = [
  { href: "/demo", label: "Interactive fixture demo" },
  { href: "/docs/cli", label: "CLI reference manual" },
  { href: "/vs/umami", label: "Kokumi vs Umami" },
  { href: "/vs/plausible", label: "Kokumi vs Plausible" },
];

export function importMarkdown(): string {
  const wb = buildImportWorkbench();
  return [
    "# Umami and Plausible importer", "", importLead, "",
    "## Key facts", "", ...importKeyFacts.map((f) => `- **${f.label}:** ${f.value}`), "",
    "## Shipped scope", "",
    "kokumi import and POST /api/v1/import normalize Umami and Plausible exports locally, verify schemas with --dry-run, and upsert 500-row D1 batches behind a temporary write token.",
    "", "## Simulator presets", "",
    "| Preset | Source | Badge | Summary |", "| --- | --- | --- | --- |",
    ...wb.presets.map((p) => `| ${p.label} | ${p.source} | ${p.badge} | ${p.summary} |`),
    "", "## Normalization and replay contract", "",
    "| Rule | Detail | Guarantee |", "| --- | --- | --- |",
    ...importContractRows.map((r) => `| ${r.rule} | ${r.detail} | ${r.guarantee} |`),
    "", "## CLI import workflow", "", "```sh", importCliSnippet, "```",
    "", "## Write API endpoint", "", "```sh", importApiSnippet, "```",
    "", "## Questions", "", ...importFaqs.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "## Related", "", ...importRelated.map((r) => `- [${r.label}](${r.href})`),
  ].join("\n").trim() + "\n";
}
