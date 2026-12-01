import type { DemoSnapshot, DemoWindow } from "./demo-fixture";

export type DemoTab = "overview" | "agents" | "posts" | "json";
export type DemoWindowDays = 7 | 14;

export interface DemoBoardState {
  windowDays: DemoWindowDays;
  tab: DemoTab;
}

export type DemoBoardEvent =
  | { type: "setWindow"; days: DemoWindowDays }
  | { type: "setTab"; tab: DemoTab };

export const demoBoardInitial: DemoBoardState = {
  windowDays: 14,
  tab: "overview",
};

export function reduceDemoBoard(state: DemoBoardState, event: DemoBoardEvent): DemoBoardState {
  switch (event.type) {
    case "setWindow":
      return { ...state, windowDays: event.days };
    case "setTab":
      return { ...state, tab: event.tab };
  }
}

export function parseDemoQuery(search: string): Partial<DemoBoardState> {
  const params = new URLSearchParams(search);
  const out: Partial<DemoBoardState> = {};
  const win = params.get("win");
  if (win === "7") out.windowDays = 7;
  if (win === "14") out.windowDays = 14;
  const tab = params.get("tab");
  if (tab === "overview" || tab === "agents" || tab === "posts" || tab === "json") out.tab = tab;
  return out;
}

export interface WindowTelemetryStats {
  median: number;
  peakDay: string;
  peakCount: number;
  peakDeltaPct: number;
}

export function computeWindowStats(win: DemoWindow): WindowTelemetryStats {
  const sorted = [...win.daily].map((d) => d.people).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length === 0
    ? 0
    : sorted.length % 2 === 1
      ? (sorted[mid] ?? 0)
      : Math.round(((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2);

  let peakDay = "";
  let peakCount = 0;
  for (const pt of win.daily) {
    if (pt.people > peakCount) {
      peakCount = pt.people;
      peakDay = pt.day;
    }
  }
  const peakDeltaPct = median > 0 ? Math.round(((peakCount - median) / median) * 100) : 0;
  return { median, peakDay, peakCount, peakDeltaPct };
}

export function buildDemoCliJson(snapshot: DemoSnapshot, days: DemoWindowDays): string {
  const win = snapshot.windows[days];
  const stats = computeWindowStats(win);
  const payload = {
    site: "mackenziebowes.com",
    window: `${days}d`,
    since: win.since,
    until: win.until,
    people_beacon: {
      total: win.peopleTotal,
      daily_median: stats.median,
      peak: { day: stats.peakDay, count: stats.peakCount, vs_median_pct: stats.peakDeltaPct },
    },
    edge_14d: {
      verified_agents: snapshot.verifiedAgents14d,
      claimed_agents: snapshot.claimedAgents14d,
      unconfirmed_browsers: snapshot.unconfirmedBrowsers14d,
    },
    top_operators: snapshot.agents.slice(0, 5).map((a) => ({
      operator: a.operator,
      product: a.product,
      band: a.band,
      requests_14d: a.total,
    })),
    top_pages: win.topPages.slice(0, 5),
  };
  return JSON.stringify(payload, null, 2);
}
