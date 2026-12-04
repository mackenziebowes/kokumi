import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  chunkRows,
  normDay,
  normHost,
  normPath,
  parseImportExport,
  type ImportRow,
} from "./import-normalizer";

describe("import-normalizer", () => {
  test("normalizes day, path, and host matching Rust import.rs", () => {
    expect(normDay("2026-11-28T10:00:00Z")).toBe("2026-11-28");
    expect(normDay(" 2026-11-29 ")).toBe("2026-11-29");
    expect(normDay("2026/11/29")).toBeNull();
    expect(normDay("short")).toBeNull();

    expect(normPath("blog/hi?ref=x#top")).toBe("/blog/hi");
    expect(normPath(" /pricing ")).toBe("/pricing");
    expect(normPath(`/${"a".repeat(250)}`).length).toBe(200);

    expect(normHost("https://www.Google.com/search?q=1")).toBe("google.com");
    expect(normHost("http://news.ycombinator.com/item?id=1")).toBe("news.ycombinator.com");
    expect(normHost("www." + "b".repeat(150)).length).toBe(120);
  });

  test("parses Umami JSON and Plausible CSV parity vectors from cli/src/domain/import.rs", () => {
    const umami = JSON.stringify([
      {
        created_at: "2026-11-28T10:00:00Z",
        url_path: "blog/hi?ref=x",
        referrer_domain: "www.google.com",
        pageviews: 14,
      },
    ]);
    const uRes = parseImportExport("umami", umami);
    expect(uRes.ok).toBe(true);
    if (uRes.ok) {
      expect(uRes.format).toBe("json");
      expect(uRes.rows[0]).toEqual({
        day: "2026-11-28",
        path: "/blog/hi",
        ref_tag: "",
        referrer_host: "google.com",
        n: 14,
      });
    }

    const plausible = "date,page,referrer_source,visitors\n2026-11-29,/pricing,https://news.ycombinator.com/item?id=1,9\n";
    const pRes = parseImportExport("plausible", plausible);
    expect(pRes.ok).toBe(true);
    if (pRes.ok) {
      expect(pRes.format).toBe("csv");
      expect(pRes.rows[0].referrer_host).toBe("news.ycombinator.com");
      expect(pRes.rows[0].n).toBe(9);
      expect(pRes.rows[0].path).toBe("/pricing");
    }
  });

  test("handles { rows: [...] } JSON, skips invalid rows, and rejects empty or schema-drifted input", () => {
    const empty = parseImportExport("umami", "   \n ");
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.code).toBe("import_empty");

    const drift = parseImportExport("plausible", "foo,bar\n1,2\n");
    expect(drift.ok).toBe(false);
    if (!drift.ok) {
      expect(drift.code).toBe("import_schema_error");
      expect(drift.detectedColumns).toEqual(["foo", "bar"]);
      expect(drift.message).toContain("SCHEMA-UPDATE.md");
    }

    const wrapped = parseImportExport(
      "umami",
      JSON.stringify({
        rows: [
          { day: "2026-11-28", path: "/ok", pageviews: 3, utm_source: "news" },
          { day: "bad-date", path: "/skip", pageviews: 5 },
          { day: "2026-11-28", path: "/zero", pageviews: 0 },
        ],
      }),
    );
    expect(wrapped.ok).toBe(true);
    if (wrapped.ok) {
      expect(wrapped.rows.length).toBe(1);
      expect(wrapped.skipped).toBe(2);
      expect(wrapped.rows[0].ref_tag).toBe("news");
    }

    const emptyJson = parseImportExport("umami", JSON.stringify([{ day: "2026-11-28", path: "/zero", n: 0 }]));
    expect(emptyJson.ok).toBe(false);
    if (!emptyJson.ok) {
      expect(emptyJson.code).toBe("import_schema_error");
      expect(emptyJson.hint).toContain("SCHEMA-UPDATE.md");
    }
  });

  test("chunks >500 rows into batches of 500 and keeps source under 5,000 chars", () => {
    const rows: ImportRow[] = Array.from({ length: 505 }, (_, i) => ({
      day: "2026-11-28",
      path: `/p/${i}`,
      ref_tag: "",
      referrer_host: "",
      n: 1,
    }));
    const batches = chunkRows(rows);
    expect(batches.length).toBe(2);
    expect(batches[0].length).toBe(500);
    expect(batches[1].length).toBe(5);

    const src = readFileSync(new URL("./import-normalizer.ts", import.meta.url), "utf8");
    expect(src.length).toBeLessThan(5000);
  });
});
