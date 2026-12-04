import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildImportWorkbench, simulateImportWorkbench } from "./import-workbench";

describe("import-workbench", () => {
  test("buildImportWorkbench exposes 4 presets and defaults to umami-json dry run", () => {
    const wb = buildImportWorkbench();
    expect(wb.presets.map((p) => p.id)).toEqual(["umami-json", "plausible-csv", "multi-batch", "schema-drift"]);
    expect(wb.defaults.source).toBe("umami");
    expect(wb.defaults.dryRun).toBe(true);

    const res = simulateImportWorkbench(wb.defaults);
    expect(res.ok).toBe(true);
    expect(res.exitCode).toBe(0);
    expect(res.exitName).toBe("ok");
    expect(res.totalRows).toBe(2);
    expect(res.batchCount).toBe(1);
    expect(res.firstBatchKey).toBe(`${wb.defaults.idemKey}-0`);
    expect(res.cliCommand).toContain("kokumi import umami --file export.json");
    expect(res.cliCommand).toContain("--dry-run");
  });

  test("simulates plausible-csv and multi-batch (505 rows / 2 batches)", () => {
    const wb = buildImportWorkbench();
    const plausible = wb.presets.find((p) => p.id === "plausible-csv")!;
    const pRes = simulateImportWorkbench({
      source: plausible.source,
      raw: plausible.raw,
      dryRun: false,
      idemKey: "plaus-01",
    });
    expect(pRes.ok).toBe(true);
    expect(pRes.totalRows).toBe(2);
    expect(pRes.batchCount).toBe(1);
    expect(pRes.cliCommand).toContain("export.csv");
    expect(pRes.cliCommand).not.toContain("--dry-run");
    const pCli = JSON.parse(pRes.cliEnvelopeJson);
    expect(pCli.data.dry_run).toBe(false);
    expect(pCli.data.imported_rows).toBe(2);
    expect(pCli.next).toEqual(["kokumi goal add", "kokumi digest on"]);

    const multi = wb.presets.find((p) => p.id === "multi-batch")!;
    const mRes = simulateImportWorkbench({
      source: multi.source,
      raw: multi.raw,
      dryRun: true,
      idemKey: "batch-key",
    });
    expect(mRes.ok).toBe(true);
    expect(mRes.totalRows).toBe(505);
    expect(mRes.batchCount).toBe(2);
    expect(mRes.previewRows.length).toBe(3);
    expect(mRes.firstBatchKey).toBe("batch-key-0");
    const worker = JSON.parse(mRes.workerPayloadJson);
    expect(worker.rows.length).toBe(3);
    expect(worker.batch_rows).toBe(500);
    expect(worker.total_batches).toBe(2);
    const mCli = JSON.parse(mRes.cliEnvelopeJson);
    expect(mCli.data.dry_run).toBe(true);
    expect(mCli.data.total_rows).toBe(505);
    expect(mCli.data.batches).toBe(2);
  });

  test("simulates schema-drift preset returning exit 2 bad_usage", () => {
    const wb = buildImportWorkbench();
    const drift = wb.presets.find((p) => p.id === "schema-drift")!;
    const res = simulateImportWorkbench({
      source: drift.source,
      raw: drift.raw,
      dryRun: true,
      idemKey: "drift-1",
    });
    expect(res.ok).toBe(false);
    expect(res.exitCode).toBe(2);
    expect(res.exitName).toBe("bad_usage");
    expect(res.detectedColumns).toEqual(["foo", "bar"]);
    expect(res.errorHint).toContain("SCHEMA-UPDATE.md");
    const cli = JSON.parse(res.cliEnvelopeJson);
    expect(cli.error).toBe("import_schema_error");
    expect(cli.fix).toBe("cat SCHEMA-UPDATE.md");
  });

  test("handles custom raw input, emits complete agentPrompt, and keeps files under 5,000 chars", () => {
    const custom = simulateImportWorkbench({
      source: "umami",
      raw: '[{"day":"2026-12-01","path":"/launch","n":42,"utm_source":"ph"}]',
      dryRun: false,
      idemKey: "custom-99",
    });
    expect(custom.ok).toBe(true);
    expect(custom.previewRows[0]).toEqual({
      day: "2026-12-01",
      path: "/launch",
      ref_tag: "ph",
      referrer_host: "",
      n: 42,
    });
    expect(custom.agentPrompt).toContain("https://kokumi.mackenziebowes.com/features/import.md");
    expect(custom.agentPrompt).toContain("--dry-run");
    expect(custom.agentPrompt).toContain("KOKUMI_WRITE_TOKEN");
    expect(custom.agentPrompt).toContain("kokumi handover");

    const wbSrc = readFileSync(new URL("./import-workbench.ts", import.meta.url), "utf8");
    const wbTestSrc = readFileSync(new URL("./import-workbench.test.ts", import.meta.url), "utf8");
    expect(wbSrc.length).toBeLessThan(5000);
    expect(wbTestSrc.length).toBeLessThan(5000);
  });
});
