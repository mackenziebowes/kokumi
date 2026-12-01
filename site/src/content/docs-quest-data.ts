import type { DocQuestNode, QuickstartObjective } from "../domain/docs-quest";

export const docNodes: readonly DocQuestNode[] = [
  {
    kind: "quest",
    step: 1,
    path: "/docs/quickstart",
    title: "Quickstart",
    summary: "Embed /visit.js and optional page metadata",
    markdownPath: "/docs/quickstart.md",
  },
  {
    kind: "quest",
    step: 2,
    path: "/docs/self-hosting",
    title: "Self-hosting",
    summary: "Provision D1, secrets, and Cloudflare Worker",
    markdownPath: "/docs/self-hosting.md",
  },
  {
    kind: "quest",
    step: 3,
    path: "/docs/api",
    title: "API reference",
    summary: "Scoped Bearer endpoints and idempotent writes",
    markdownPath: "/docs/api.md",
  },
  {
    kind: "quest",
    step: 4,
    path: "/docs/cli",
    title: "CLI and agent skills",
    summary: "JSON envelopes, dual skills, and handover",
    markdownPath: "/docs/cli.md",
  },
  {
    kind: "codex",
    path: "/docs/data-and-privacy",
    title: "Data and privacy",
    summary: "Rotating daily salt, unlinked geo, zero cookies",
    markdownPath: "/docs/data-and-privacy.md",
  },
];

export const quickstartObjectives: readonly QuickstartObjective[] = [
  { id: "add-script", label: "Add /visit.js script tag", sectionAnchor: "#add-the-script", docPath: "/docs/quickstart" },
  { id: "verify-ingest", label: "Verify /api/hit and /api/engaged", sectionAnchor: "#view-dwell-scroll", docPath: "/docs/quickstart" },
  { id: "name-page", label: "Optional: name editorial pages", sectionAnchor: "#name-the-page", docPath: "/docs/quickstart" },
  { id: "read-api", label: "Check live counts via API or CLI", sectionAnchor: "#next", docPath: "/docs/api" },
];
