import type { DocSpec } from "../domain/doc-page";
import { apiReadCodex } from "./codex-api-read";
import { apiStatusCodex, apiWriteCodex } from "./codex-api-write";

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
      heading: apiReadCodex.heading,
      paragraphs: [],
      codex: apiReadCodex,
    },
    {
      id: "write-routes",
      heading: apiWriteCodex.heading,
      paragraphs: [],
      codex: apiWriteCodex,
    },
    {
      id: "status-codes",
      heading: apiStatusCodex.heading,
      paragraphs: [],
      codex: apiStatusCodex,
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
