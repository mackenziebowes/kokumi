import type { DemoWindow } from "./demo-fixture";

export type DemoTab = "overview" | "agents" | "posts" | "privacy" | "json";
export type DemoWindowDays = 7 | 14;
export type DemoNoiseMode = "quarantined" | "naive";
export type DemoFilter =
  | { kind: "none" }
  | { kind: "day"; day: string }
  | { kind: "path"; path: string }
  | { kind: "source"; source: string };

export interface DemoBoardState {
  windowDays: DemoWindowDays;
  tab: DemoTab;
  filter: DemoFilter;
  noiseMode: DemoNoiseMode;
}

export type DemoBoardEvent =
  | { type: "setWindow"; days: DemoWindowDays }
  | { type: "setTab"; tab: DemoTab }
  | { type: "selectDay"; day: string }
  | { type: "selectPath"; path: string }
  | { type: "selectSource"; source: string }
  | { type: "clearFilter" }
  | { type: "setNoiseMode"; mode: DemoNoiseMode };

export const demoBoardInitial: DemoBoardState = {
  windowDays: 14,
  tab: "overview",
  filter: { kind: "none" },
  noiseMode: "quarantined",
};

function toggleFilter(current: DemoFilter, next: Exclude<DemoFilter, { kind: "none" }>): DemoFilter {
  if (current.kind !== next.kind) return next;
  if (current.kind === "day" && next.kind === "day" && current.day === next.day) return { kind: "none" };
  if (current.kind === "path" && next.kind === "path" && current.path === next.path) return { kind: "none" };
  if (current.kind === "source" && next.kind === "source" && current.source === next.source) return { kind: "none" };
  return next;
}

export function reduceDemoBoard(state: DemoBoardState, event: DemoBoardEvent): DemoBoardState {
  switch (event.type) {
    case "setWindow":
      return { ...state, windowDays: event.days, filter: { kind: "none" } };
    case "setTab":
      return { ...state, tab: event.tab };
    case "selectDay":
      return { ...state, filter: toggleFilter(state.filter, { kind: "day", day: event.day }) };
    case "selectPath":
      return { ...state, filter: toggleFilter(state.filter, { kind: "path", path: event.path }) };
    case "selectSource":
      return { ...state, filter: toggleFilter(state.filter, { kind: "source", source: event.source }) };
    case "clearFilter":
      return { ...state, filter: { kind: "none" } };
    case "setNoiseMode":
      return { ...state, noiseMode: event.mode };
    default:
      throw new Error(`Unhandled demo board event: ${JSON.stringify(event)}`);
  }
}

export function isDemoTab(value: string | null): value is DemoTab {
  return value === "overview" || value === "agents" || value === "posts" || value === "privacy" || value === "json";
}

export function parseDemoQuery(search: string): Partial<Pick<DemoBoardState, "windowDays" | "tab">> {
  const params = new URLSearchParams(search);
  const out: Partial<Pick<DemoBoardState, "windowDays" | "tab">> = {};
  const win = params.get("win");
  if (win === "7" || win === "14") out.windowDays = Number(win) as 7 | 14;
  const tab = params.get("tab");
  if (isDemoTab(tab)) out.tab = tab;
  return out;
}

export function formatDemoQuery(state: Pick<DemoBoardState, "windowDays" | "tab">): string {
  return `?win=${state.windowDays}&tab=${state.tab}`;
}

export interface WindowTelemetryStats {
  median: number;
  peakDay: string;
  peakCount: number;
  peakDeltaPct: number;
  lowDay: string;
  lowCount: number;
  partialDay: string;
  partialCount: number;
  completedCount: number;
}

export function computeWindowStats(win: DemoWindow): WindowTelemetryStats {
  const last = win.daily[win.daily.length - 1];
  const completed = win.daily.length > 1 ? win.daily.slice(0, -1) : win.daily;
  const sorted = completed.map((d) => d.people).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length === 0
    ? 0
    : sorted.length % 2 === 1
      ? (sorted[mid] ?? 0)
      : Math.round(((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2);

  let peakDay = "";
  let peakCount = -1;
  let lowDay = "";
  let lowCount = Number.POSITIVE_INFINITY;
  for (const pt of completed) {
    if (pt.people > peakCount) {
      peakCount = pt.people;
      peakDay = pt.day;
    }
    if (pt.people < lowCount) {
      lowCount = pt.people;
      lowDay = pt.day;
    }
  }
  const safePeak = Math.max(0, peakCount);
  const safeLow = Number.isFinite(lowCount) ? lowCount : 0;
  const peakDeltaPct = median > 0 ? Math.round(((safePeak - median) / median) * 100) : 0;
  return {
    median,
    peakDay,
    peakCount: safePeak,
    peakDeltaPct,
    lowDay,
    lowCount: safeLow,
    partialDay: last?.day ?? "",
    partialCount: last?.people ?? 0,
    completedCount: completed.length,
  };
}

export { deriveDemoWhatMoved, filterDemoWindow, type FilteredWindowView, type MovedSignal, type MovedTone } from "./demo-projections";
