import type { DocQuestNode, QuickstartObjective } from "../domain/docs-quest";
import { docsRegistry } from "./docs-facts";

export const docNodes: readonly DocQuestNode[] = docsRegistry.map((entry) =>
  entry.kind === "quest"
    ? {
        kind: "quest",
        step: entry.step,
        path: entry.path,
        title: entry.title,
        summary: entry.summary,
        markdownPath: entry.markdownPath,
      }
    : {
        kind: "codex",
        path: entry.path,
        title: entry.title,
        summary: entry.summary,
        markdownPath: entry.markdownPath,
      },
);

export const quickstartObjectives: readonly QuickstartObjective[] = [
  { id: "add-script", label: "Add /visit.js script tag", sectionAnchor: "#add-the-script", docPath: "/docs/quickstart" },
  { id: "verify-ingest", label: "Verify /api/hit and /api/engaged", sectionAnchor: "#view-dwell-scroll", docPath: "/docs/quickstart" },
  { id: "name-page", label: "Optional: name editorial pages", sectionAnchor: "#name-the-page", docPath: "/docs/quickstart" },
  { id: "read-api", label: "Check live counts via API or CLI", sectionAnchor: "#next", docPath: "/docs/api" },
];
