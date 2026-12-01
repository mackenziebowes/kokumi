import type { DocSpec } from "../domain/doc-page";
import { apiReadRoutesTable, apiWriteRoutesTable } from "./docs-api-tables";

export const docsApiPath = "/docs/api";

export const docsApiSpec: DocSpec = {
  path: docsApiPath,
  description: "Scoped Bearer authentication, /api/v1/* read/write routes, idempotency keys, and truncation caps.",
  lead: [
    "Every ",
    { text: "/api/v1/*", code: true },
    " endpoint requires a Bearer token checked against scoped tokens in ",
    { text: "api_tokens", code: true },
    " (with legacy ",
    { text: "READ_TOKEN", code: true },
    " fallback only when zero active token rows exist), rate-limited via ",
    { text: "API_LIMIT", code: true },
    ", and logged to ",
    { text: "api_audit_log", code: true },
    ".",
  ],
  sections: [
    {
      id: "auth-and-scopes",
      heading: "Scoped authentication and rate limits",
      paragraphs: [
        [
          "Tokens carry one of three hierarchical scopes: ",
          { text: "read", code: true },
          ", ",
          { text: "write", code: true },
          ", or ",
          { text: "admin", code: true },
          ". Missing or invalid tokens return ",
          { text: "401", code: true },
          ", insufficient scope returns ",
          { text: "403", code: true },
          ", and throttled callers return ",
          { text: "429", code: true },
          ".",
        ],
      ],
      code: {
        lang: "sh",
        scope: { kind: "read" },
        placeholders: ["$READ_TOKEN", "example.com"],
        expectedSignal: { code: "HTTP 200", proof: "JSON with from, edge[], and beacon[]" },
        content: "curl -sS -H \"Authorization: Bearer $READ_TOKEN\" https://example.com/api/v1/counts?days=7",
      },
    },
    {
      id: "read-routes",
      heading: "Read routes (TokenScope::Read)",
      paragraphs: [
        [
          "Bounded list endpoints return ",
          { text: "truncated: true", code: true },
          " whenever their query cap is reached (for example 5,000 rows on ",
          { text: "views", code: true },
          ", 50,000 rows on ",
          { text: "internal", code: true },
          ", and 500 rows on ",
          { text: "posts", code: true },
          ").",
        ],
      ],
      table: apiReadRoutesTable,
    },
    {
      id: "write-routes",
      heading: "Write routes (TokenScope::Write)",
      paragraphs: [
        [
          "Write endpoints accept ",
          { text: "Idempotency-Key", code: true },
          " headers persisted in D1 ",
          { text: "idempotency_keys", code: true },
          ". Replays return ",
          { text: "200", code: true },
          " with ",
          { text: "x-idempotent-replay: true", code: true },
          "; reusing the same key on a different route returns ",
          { text: "409", code: true },
          ".",
        ],
      ],
      table: apiWriteRoutesTable,
    },
    {
      id: "beacon-routes",
      heading: "Public beacon routes",
      paragraphs: [
        [
          "POST ",
          { text: "/api/hit", code: true },
          ", ",
          { text: "/api/engaged", code: true },
          ", and ",
          { text: "/api/events", code: true },
          " accept unauthenticated browser beacons with CORS headers and respond ",
          { text: "204", code: true },
          ". Static beacon script lives at ",
          { text: "GET /visit.js", code: true },
          ".",
        ],
      ],
    },
  ],
  related: [
    { href: "/docs/cli", label: "CLI reference" },
    { href: "/docs/self-hosting", label: "Self-hosting guide" },
    { href: "/docs/data-and-privacy", label: "Data and privacy ledger" },
  ],
};
