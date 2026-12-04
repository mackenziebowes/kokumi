import { parseImportExport, type ImportRow, type ImportSource } from "./import-normalizer";

export type ImportPresetId = "umami-json" | "plausible-csv" | "multi-batch" | "schema-drift";
export interface ImportPreset { id: ImportPresetId; label: string; badge: string; source: ImportSource; isError: boolean; raw: string; summary: string; }
export interface ImportSimInput { source: ImportSource; raw: string; dryRun: boolean; idemKey: string; }
export interface ImportSimResult {
  ok: boolean; statusBadge: string; exitCode: 0 | 2; exitName: "ok" | "bad_usage";
  totalRows: number; batchCount: number; firstBatchKey: string; previewRows: readonly ImportRow[];
  workerPayloadJson: string; cliEnvelopeJson: string; cliCommand: string; agentPrompt: string;
  errorHint: string | null; detectedColumns: readonly string[];
}
export interface ImportWorkbenchData { presets: readonly ImportPreset[]; defaults: ImportSimInput; }

const multiCsv = (n = 505) =>
  ["date,page,referrer_source,visitors", ...Array.from({ length: n }, (_, i) => `2026-11-${String((i % 28) + 1).padStart(2, "0")},/docs/item-${i + 1},https://www.google.com/?q=${i},${(i % 9) + 1}`)].join("\n");

const j = (v: unknown) => JSON.stringify(v, null, 2);
const PRESETS: readonly ImportPreset[] = (
  [
    ["umami-json", "Umami JSON", "exit 0", "umami", false, j([
      { created_at: "2026-11-28T10:00:00Z", url_path: "blog/hi?ref=x", referrer_domain: "www.google.com", pageviews: 14 },
      { created_at: "2026-11-29T08:30:00Z", url_path: "/pricing", referrer_domain: "https://news.ycombinator.com/item?id=1", utm_source: "launch", pageviews: 32 },
    ]), "Normalizes created_at, url_path, referrer_domain."],
    ["plausible-csv", "Plausible CSV", "exit 0", "plausible", false, "date,page,referrer_source,visitors\n2026-11-29,/pricing,https://news.ycombinator.com/item?id=1,9\n2026-11-30,/docs,www.bing.com,18\n", "Parses Plausible CSV."],
    ["multi-batch", "505-row batch", "2 batches", "plausible", false, multiCsv(505), "Chunks 505 rows into 500-row batches."],
    ["schema-drift", "Schema drift", "exit 2", "plausible", true, "foo,bar\n1,2\n", "Exits 2 with SCHEMA-UPDATE.md hint."],
  ] as const
).map(([id, label, badge, source, isError, raw, summary]) => ({ id, label, badge, source, isError, raw, summary }));

const cmd = (s: ImportSource, ext: "csv" | "json", dry: boolean, k: string) =>
  `kokumi import ${s} --file export.${ext} --write-token-env KOKUMI_WRITE_TOKEN${dry ? " --dry-run" : ""} --idempotency-key ${k}`;

export const buildImportWorkbench = (): ImportWorkbenchData => ({
  presets: PRESETS,
  defaults: { source: "umami", raw: PRESETS[0].raw, dryRun: true, idemKey: "import-20261204-01" },
});

export function simulateImportWorkbench(input: ImportSimInput): ImportSimResult {
  const res = parseImportExport(input.source, input.raw), idem = input.idemKey.trim() || "import-20261204-01", t = input.raw.trim();
  const ext: "csv" | "json" = res.ok ? res.format : t[0] === "[" || t[0] === "{" ? "json" : "csv";
  const cliCommand = cmd(input.source, ext, input.dryRun, idem);
  const agentPrompt = `1. Fetch https://kokumi.mackenziebowes.com/features/import.md\n2. Preview with --dry-run: ${cmd(input.source, ext, true, idem)}\n3. Import with scoped write token: ${cmd(input.source, ext, false, idem)}\n4. Revoke write token via kokumi handover`;

  if (!res.ok) return {
    ok: false, statusBadge: "exit 2 bad_usage", exitCode: 2, exitName: "bad_usage",
    totalRows: 0, batchCount: 0, firstBatchKey: "", previewRows: [], cliCommand, agentPrompt,
    workerPayloadJson: j({ error: res.code, message: res.message, detected_columns: res.detectedColumns }),
    cliEnvelopeJson: j({ schema_version: 1, error: "import_schema_error", message: res.message, fix: "cat SCHEMA-UPDATE.md", human: false }),
    errorHint: res.hint, detectedColumns: res.detectedColumns,
  };

  const totalRows = res.rows.length, batchCount = res.batches.length, previewRows = res.rows.slice(0, 3), batchRows = res.batches[0].length;
  const workerPayloadJson = j(totalRows > 3
    ? { source: input.source, rows: previewRows, batch_rows: batchRows, total_batches: batchCount, note: `Preview 3 rows (${batchRows} batch_rows, ${batchCount} total_batches).` }
    : { source: input.source, rows: previewRows });
  const data = input.dryRun
    ? { dry_run: true, idempotency_key: idem, source: input.source, total_rows: totalRows, batches: batchCount }
    : { dry_run: false, idempotency_key: idem, source: input.source, imported_rows: totalRows, batches: batchCount, stage: "imported" };
  return {
    ok: true, statusBadge: input.dryRun ? "exit 0 dry_run" : "exit 0 ok", exitCode: 0, exitName: "ok",
    totalRows, batchCount, firstBatchKey: `${idem}-0`, previewRows, cliCommand, agentPrompt, workerPayloadJson,
    cliEnvelopeJson: j({ schema_version: 1, command: "import", site: "main", data, next: ["kokumi goal add", "kokumi digest on"], warnings: res.warnings }),
    errorHint: null, detectedColumns: [],
  };
}
