import { docNodes, quickstartObjectives } from "../content/docs-quest-data";

export type DocNodeKind = "quest" | "codex";

export type QuestDocPath =
  | "/docs/quickstart"
  | "/docs/self-hosting"
  | "/docs/api"
  | "/docs/cli";

export type DocQuestNode =
  | { kind: "quest"; step: number; path: QuestDocPath; title: string; summary: string; markdownPath: string }
  | { kind: "codex"; path: "/docs/data-and-privacy"; title: string; summary: string; markdownPath: string };

export type ObjectiveId = "add-script" | "verify-ingest" | "name-page" | "read-api";

export type ObjectiveStatus =
  | { kind: "pending" }
  | { kind: "staged"; at: number }
  | { kind: "confirmed"; at: number };

export type QuestPhase = "idle" | "in_progress" | "complete";

export type QuickstartObjective = {
  id: ObjectiveId;
  label: string;
  sectionAnchor: string;
  docPath: string;
};

export type QuestState = {
  version: 1;
  objectives: Record<ObjectiveId, ObjectiveStatus>;
};

export type QuestAction =
  | { type: "hydrate"; state: QuestState }
  | { type: "stage_from_copy"; id: ObjectiveId; now: number }
  | { type: "toggle_confirm"; id: ObjectiveId; now: number }
  | { type: "reset" };

export type DocProgression = {
  current: DocQuestNode | null;
  prev: Extract<DocQuestNode, { kind: "quest" }> | null;
  next: Extract<DocQuestNode, { kind: "quest" }> | null;
};

export function initialQuestState(): QuestState {
  return {
    version: 1,
    objectives: {
      "add-script": { kind: "pending" },
      "verify-ingest": { kind: "pending" },
      "name-page": { kind: "pending" },
      "read-api": { kind: "pending" },
    },
  };
}

export function reduceQuest(state: QuestState, action: QuestAction): QuestState {
  switch (action.type) {
    case "hydrate":
      return action.state;
    case "stage_from_copy": {
      const cur = state.objectives[action.id];
      if (!cur || cur.kind === "confirmed") return state;
      return { ...state, objectives: { ...state.objectives, [action.id]: { kind: "staged", at: action.now } } };
    }
    case "toggle_confirm": {
      const cur = state.objectives[action.id];
      if (!cur) return state;
      const next: ObjectiveStatus = cur.kind === "confirmed" ? { kind: "pending" } : { kind: "confirmed", at: action.now };
      return { ...state, objectives: { ...state.objectives, [action.id]: next } };
    }
    case "reset":
      return initialQuestState();
    default:
      throw new Error(`Unhandled quest action: ${JSON.stringify(action)}`);
  }
}

export function questProgress(state: QuestState): { confirmed: number; staged: number; total: number } {
  const vals = quickstartObjectives.map((o) => state.objectives[o.id]);
  return {
    confirmed: vals.filter((v) => v.kind === "confirmed").length,
    staged: vals.filter((v) => v.kind === "staged").length,
    total: quickstartObjectives.length,
  };
}

export function questPhase(state: QuestState): QuestPhase {
  const { confirmed, staged, total } = questProgress(state);
  if (confirmed === total) return "complete";
  if (confirmed === 0 && staged === 0) return "idle";
  return "in_progress";
}

export function progressionFor(path: string): DocProgression {
  const current = docNodes.find((n) => n.path === path) ?? null;
  if (!current || current.kind === "codex") return { current, prev: null, next: null };
  const track = docNodes.filter((n): n is Extract<DocQuestNode, { kind: "quest" }> => n.kind === "quest");
  const idx = track.findIndex((n) => n.path === path);
  return {
    current,
    prev: idx > 0 ? track[idx - 1] : null,
    next: idx >= 0 && idx < track.length - 1 ? track[idx + 1] : null,
  };
}

export { parseQuestState, serializeQuestState, buildAgentHandoff } from "./docs-quest-io";
