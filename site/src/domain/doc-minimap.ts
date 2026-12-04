import type { DocSection, DocSpec } from "./doc-page";

export interface MinimapSection {
  id: string;
  heading: string;
  index: number;
  weight: 1 | 2 | 3 | 4;
  hasCode: boolean;
  hasTable: boolean;
}

export type MinimapMode =
  | { kind: "tracking" }
  | { kind: "jumping"; targetId: string };

export interface MinimapState {
  sections: readonly MinimapSection[];
  activeId: string;
  visibleIds: readonly string[];
  atBottom: boolean;
  drawerOpen: boolean;
  mode: MinimapMode;
}

export type MinimapEvent =
  | { type: "intersect"; id: string; isIntersecting: boolean }
  | { type: "scroll_edge"; atBottom: boolean }
  | { type: "jump"; id: string }
  | { type: "jump_settled" }
  | { type: "toggle_drawer" }
  | { type: "close_drawer" };

export function minimapInitial(
  sections: readonly MinimapSection[],
  initialHash?: string,
): MinimapState {
  const clean = initialHash?.replace(/^#/, "") ?? "";
  const matched = sections.some((s) => s.id === clean);
  return {
    sections,
    activeId: matched ? clean : (sections[0]?.id ?? ""),
    visibleIds: [],
    atBottom: false,
    drawerOpen: false,
    mode: { kind: "tracking" },
  };
}

export function resolveActiveId(
  sections: readonly MinimapSection[],
  visibleIds: readonly string[],
  atBottom: boolean,
  fallbackId: string,
): string {
  if (!sections.length) return fallbackId;
  if (atBottom) return sections[sections.length - 1].id;
  const hit = sections.find((s) => visibleIds.includes(s.id));
  return hit ? hit.id : fallbackId;
}

export function minimapReduce(state: MinimapState, event: MinimapEvent): MinimapState {
  switch (event.type) {
    case "jump":
      if (!state.sections.some((s) => s.id === event.id)) return state;
      return {
        ...state,
        activeId: event.id,
        drawerOpen: false,
        mode: { kind: "jumping", targetId: event.id },
      };
    case "jump_settled":
      if (state.mode.kind !== "jumping") return state;
      return { ...state, mode: { kind: "tracking" } };
    case "intersect": {
      const visibleIds = event.isIntersecting
        ? state.visibleIds.includes(event.id)
          ? state.visibleIds
          : [...state.visibleIds, event.id]
        : state.visibleIds.filter((id) => id !== event.id);
      const activeId =
        state.mode.kind === "tracking"
          ? resolveActiveId(state.sections, visibleIds, state.atBottom, state.activeId)
          : state.activeId;
      return { ...state, visibleIds, activeId };
    }
    case "scroll_edge": {
      const activeId =
        state.mode.kind === "tracking"
          ? resolveActiveId(state.sections, state.visibleIds, event.atBottom, state.activeId)
          : state.activeId;
      return { ...state, atBottom: event.atBottom, activeId };
    }
    case "toggle_drawer":
      return { ...state, drawerOpen: !state.drawerOpen };
    case "close_drawer":
      return state.drawerOpen ? { ...state, drawerOpen: false } : state;
    default:
      throw new Error(`Unhandled minimap event: ${JSON.stringify(event)}`);
  }
}

export function minimapProgress(state: MinimapState): number {
  if (!state.sections.length) return 0;
  const idx = state.sections.findIndex((s) => s.id === state.activeId);
  const pos = idx >= 0 ? idx + 1 : 1;
  return Math.round((pos / state.sections.length) * 100);
}

export function sectionWeight(input: {
  paragraphs: number;
  hasCode: boolean;
  tableRows?: number;
}): 1 | 2 | 3 | 4 {
  const score =
    input.paragraphs +
    (input.hasCode ? 1 : 0) +
    (input.tableRows && input.tableRows > 4 ? 2 : input.tableRows ? 1 : 0);
  return Math.min(4, Math.max(1, score)) as 1 | 2 | 3 | 4;
}

export function sectionsFromDocSpec(spec: DocSpec): MinimapSection[] {
  return spec.sections.map((s: DocSection, i: number) => ({
    id: s.id,
    heading: s.heading,
    index: i + 1,
    hasCode: Boolean(s.code),
    hasTable: Boolean(s.table || s.codex),
    weight: sectionWeight({
      paragraphs: s.paragraphs.length + (s.codex?.intro ? 1 : 0),
      hasCode: Boolean(s.code),
      tableRows: s.table?.rows.length ?? s.codex?.entries.length,
    }),
  }));
}
