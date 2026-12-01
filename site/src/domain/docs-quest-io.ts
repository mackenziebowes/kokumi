import { quickstartObjectives } from "../content/docs-quest-data";
import { initialQuestState, type ObjectiveStatus, type QuestState } from "./docs-quest";

function isStatus(v: unknown): v is ObjectiveStatus {
  if (!v || typeof v !== "object") return false;
  const r = v as Record<string, unknown>;
  return r.kind === "pending" || ((r.kind === "staged" || r.kind === "confirmed") && typeof r.at === "number");
}

export function parseQuestState(raw: string | null): QuestState {
  const base = initialQuestState();
  if (!raw) return base;
  try {
    const p = JSON.parse(raw) as Record<string, unknown>;
    if (!p || p.version !== 1 || !p.objectives || typeof p.objectives !== "object") return base;
    const inc = p.objectives as Record<string, unknown>;
    const objectives = { ...base.objectives };
    for (const obj of quickstartObjectives) {
      if (isStatus(inc[obj.id])) objectives[obj.id] = inc[obj.id] as ObjectiveStatus;
    }
    return { version: 1, objectives };
  } catch {
    return base;
  }
}

export function serializeQuestState(state: QuestState): string {
  return JSON.stringify(state);
}

export function buildAgentHandoff(state: QuestState, origin = "https://kokumi.dev"): string {
  const clean = origin.replace(/\/$/, "");
  const remaining = quickstartObjectives.filter((o) => state.objectives[o.id].kind !== "confirmed");
  const docs = ["/docs/quickstart.md", "/docs/self-hosting.md", "/docs/api.md", "/docs/cli.md"].map((d) => `${clean}${d}`);
  if (!remaining.length) {
    return `All Kokumi quickstart objectives are confirmed. Run \`kokumi health\` to verify.\nDocs: ${docs.join(" ")}`;
  }
  return [
    "Complete remaining Kokumi setup steps:",
    ...remaining.map((o) => {
      const st = state.objectives[o.id].kind === "staged" ? " (snippet copied, unconfirmed)" : "";
      return `- ${o.label}${st} -> ${clean}${o.docPath}${o.sectionAnchor}`;
    }),
    "",
    "Canonical Markdown twins:",
    ...docs.map((d) => `- ${d}`),
  ].join("\n");
}
