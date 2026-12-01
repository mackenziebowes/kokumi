import type { DocSpec } from "../domain/doc-page";
import { privacyRows } from "./privacy-rows";

export const docsPrivacyPath = "/docs/data-and-privacy";

export const docsPrivacySpec: DocSpec = {
  path: docsPrivacyPath,
  description: "Exact stored and omitted fields across edge hits, beacons, geo counts, and tool calls.",
  lead: [
    "Every claim below is auditable directly against ",
    { text: "schema.sql", code: true },
    " and ",
    { text: "kokumi privacy --table --format md", code: true },
    ". Zero cookies, zero localStorage, zero third-party ad pixels.",
  ],
  sections: [
    {
      id: "architecture-choices",
      heading: "Core privacy mechanics",
      paragraphs: [
        [
          "1. ",
          { text: "Daily-rotating salt", code: true },
          ": visitor keys use ",
          { text: "SHA-256(VISITOR_SALT || day || ip || ua)", code: true },
          " (truncated to 12 bytes) so keys expire automatically at midnight UTC without extra state.",
        ],
        [
          "2. ",
          { text: "Unlinked geo counts", code: true },
          ": country, region, and city are aggregated into ",
          { text: "geo_hits (day, country, region, city, n)", code: true },
          " rather than joined onto individual ",
          { text: "views", code: true },
          " rows, with ",
          { text: "RAW_IP_OPT_IN", code: true },
          " off by default.",
        ],
      ],
    },
    {
      id: "stored-and-omitted",
      heading: "What Kokumi keeps and what it omits",
      paragraphs: [
        [
          "Table synced from ",
          { text: "privacy-rows.ts", code: true },
          " (inspect live Worker output with ",
          { text: "kokumi privacy --table --format ts", code: true },
          ").",
        ],
      ],
      table: {
        headers: ["Stream", "Keeps", "Omits"],
        rows: privacyRows.map((r) => [r.name, r.keeps, r.omits]),
      },
    },
    {
      id: "generate-from-worker",
      heading: "Regenerating your site's own privacy notice",
      paragraphs: [
        [
          "Export your deployment's exact live ledger in Markdown or TypeScript straight from the CLI.",
        ],
      ],
      code: {
        lang: "sh",
        scope: { kind: "read" },
        expectedSignal: { code: "exit 0", proof: "Live privacy ledger printed from Worker" },
        content: "kokumi privacy --table --format md\nkokumi privacy --table --format ts > src/content/privacy-rows.ts",
      },
    },
  ],
  related: [
    { href: "/features/privacy", label: "Privacy overview" },
    { href: "/docs/cli", label: "CLI reference" },
    { href: "/docs/api", label: "API reference" },
  ],
};
