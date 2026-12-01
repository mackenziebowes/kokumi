import type { CodexGroup } from "../domain/reference-codex";
import { apiReadCoreEntries } from "./codex-api-core";
import { apiReadOpsEntries } from "./codex-api-ops";

export const apiReadCodex: CodexGroup = {
  id: "read-routes",
  heading: "Read routes (TokenScope::Read)",
  intro: "Bounded list endpoints return truncated: true whenever their query cap is reached (5,000 rows on views, 50,000 rows on internal, and 500 rows on posts).",
  entries: [...apiReadCoreEntries, ...apiReadOpsEntries],
};
