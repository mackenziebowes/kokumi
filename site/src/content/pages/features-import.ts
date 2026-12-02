import type { PageCopy } from "../../domain/page-copy";

export const featuresImportPage: PageCopy = {
  path: "/features/import",
  lead: "Bring your historical daily aggregates from Umami or Plausible when you switch to Kokumi. Validate exports locally with --dry-run, then upsert them into D1 in idempotent batches.",
  sections: [
    {
      heading: "Preview Umami and Plausible exports before writing a row",
      body: "The importer accepts Umami and Plausible CSV or JSON exports via kokumi import. Run with --dry-run first to catch malformed rows before sending anything to your Worker.",
      bullets: [
        "Supports umami and plausible CSV and JSON exports.",
        "Upserts daily aggregates directly into the D1 visits table.",
        "Returns exit code 2 (bad_usage) on invalid flags or arguments before making network calls.",
      ],
      code: {
        lang: "sh",
        snippet: "kokumi import plausible --file export.csv --dry-run",
      },
    },
    {
      heading: "Chunked, retry-safe API ingestion",
      body: "Under the hood, POST /api/v1/import accepts up to 500 rows per batch under write scope. Attach a unique Idempotency-Key per chunk so retrying a failed upload never double-counts your history.",
      bullets: [
        'Payload contract: { source: "umami" | "plausible", rows[<=500] }.',
        "Identical chunk retries return 200 with x-idempotent-replay: true.",
        "Cross-route key reuse fails loudly with HTTP 409.",
      ],
      code: {
        lang: "sh",
        snippet: 'curl -sS -X POST -H "Authorization: Bearer $WRITE_TOKEN" -H "Idempotency-Key: import-batch-01" -d \'{"source":"plausible","rows":[]}\' https://example.com/api/v1/import',
      },
    },
  ],
};
