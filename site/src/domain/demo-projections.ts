import type { DemoCountRow, DemoDayPoint, DemoSnapshot, DemoWindow } from "./demo-fixture";
import { computeWindowStats, type DemoFilter, type DemoWindowDays } from "./demo-observatory";

export type MovedTone = "moved" | "human" | "verified" | "claimed";

export interface MovedSignal {
  id: string;
  tone: MovedTone;
  kicker: string;
  label: string;
  detail: string;
}

export function deriveDemoWhatMoved(snapshot: DemoSnapshot, days: DemoWindowDays): MovedSignal[] {
  const win = snapshot.windows[days];
  const stats = computeWindowStats(win);
  const topPage = win.topPages.find((p) => p.label !== "/") ?? win.topPages[0];
  const totalAi = snapshot.verifiedAgents14d + snapshot.claimedAgents14d;
  const verifiedPct = totalAi > 0 ? Math.round((snapshot.verifiedAgents14d / totalAi) * 100) : 0;
  const out: MovedSignal[] = [
    {
      id: "peak-day",
      tone: "moved",
      kicker: "Peak completed day",
      label: `${stats.peakDay}: ${stats.peakCount} people`,
      detail: `+${stats.peakDeltaPct}% vs ${stats.median}/d median (${stats.partialDay.slice(5)} partial excluded)`,
    },
  ];
  if (topPage) {
    out.push({
      id: "top-page",
      tone: "human",
      kicker: `Top content (${days}d)`,
      label: topPage.label,
      detail: `${topPage.n} beacon people in ${days}d window`,
    });
  }
  out.push({
    id: "verified-ai",
    tone: "verified",
    kicker: "Verified AI share (14d)",
    label: `${verifiedPct}% IP-verified`,
    detail: `${snapshot.verifiedAgents14d.toLocaleString()} CIDR-verified vs ${snapshot.claimedAgents14d} claimed UA`,
  });
  out.push({
    id: "beacon-dip",
    tone: "claimed",
    kicker: "Beacon dip diagnostic",
    label: `${stats.lowDay}: ${stats.lowCount} hits`,
    detail: `Lowest completed day vs ${stats.median}/d median (Exit 3 health check)`,
  });
  return out;
}

export type RawDayRow = { day: string; path: string; ref?: string; referrer_host?: string; n: number };

const top = (m: Map<string, number>, cap: number): DemoCountRow[] =>
  [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, cap).map(([label, n]) => ({ label, n }));

export function summarizeWindow(rows: RawDayRow[], daysList: string[], days: 7 | 14): DemoWindow {
  const allowed = new Set(daysList.slice(-days));
  const byDay = new Map<string, number>(), byPage = new Map<string, number>(), bySrc = new Map<string, number>(), slices = new Map<string, { day: string; path: string; source: string; n: number }>();
  let peopleTotal = 0;
  for (const r of rows) {
    if (!allowed.has(r.day)) continue;
    const src = r.ref?.trim() || r.referrer_host?.trim() || "Direct";
    peopleTotal += r.n;
    byDay.set(r.day, (byDay.get(r.day) ?? 0) + r.n);
    byPage.set(r.path, (byPage.get(r.path) ?? 0) + r.n);
    bySrc.set(src, (bySrc.get(src) ?? 0) + r.n);
    const sk = `${r.day}\0${r.path}\0${src}`;
    const cur = slices.get(sk);
    if (cur) cur.n += r.n;
    else slices.set(sk, { day: r.day, path: r.path, source: src, n: r.n });
  }
  const daily = [...allowed].sort().map((day) => ({ day, people: byDay.get(day) ?? 0 }));
  return { days, since: daily[0]?.day ?? "", until: daily[daily.length - 1]?.day ?? "", peopleTotal, daily, topPages: top(byPage, 10), topSources: top(bySrc, 8), slices: [...slices.values()] };
}

export interface FilteredWindowView {
  peopleTotal: number;
  daily: DemoDayPoint[];
  topPages: DemoCountRow[];
  topSources: DemoCountRow[];
}

export function filterDemoWindow(win: DemoWindow, filter: DemoFilter): FilteredWindowView {
  if (filter.kind === "none") {
    return { peopleTotal: win.peopleTotal, daily: win.daily, topPages: win.topPages, topSources: win.topSources };
  }
  const byDay = new Map<string, number>();
  const byPage = new Map<string, number>();
  const bySource = new Map<string, number>();
  let peopleTotal = 0;

  for (const s of win.slices) {
    const match =
      (filter.kind === "day" && s.day === filter.day) ||
      (filter.kind === "path" && s.path === filter.path) ||
      (filter.kind === "source" && s.source === filter.source);
    if (!match) continue;
    peopleTotal += s.n;
    byDay.set(s.day, (byDay.get(s.day) ?? 0) + s.n);
    byPage.set(s.path, (byPage.get(s.path) ?? 0) + s.n);
    bySource.set(s.source, (bySource.get(s.source) ?? 0) + s.n);
  }

  const top = (m: Map<string, number>, cap: number): DemoCountRow[] =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, cap).map(([label, n]) => ({ label, n }));

  return {
    peopleTotal,
    daily: filter.kind === "day" ? win.daily : win.daily.map((d) => ({ day: d.day, people: byDay.get(d.day) ?? 0 })),
    topPages: filter.kind === "path" ? win.topPages : top(byPage, 10),
    topSources: filter.kind === "source" ? win.topSources : top(bySource, 8),
  };
}
