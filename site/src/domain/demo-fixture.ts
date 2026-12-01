import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export type DemoDayPoint = { day: string; people: number };
export type DemoCountRow = { label: string; n: number };
export type DemoAgentRow = { operator: string; product: string; band: "verified" | "claimed"; total: number };
export type DemoPostRow = { path: string; title: string; publishedAt: string; label: string; people14d: number };

export type DemoWindow = {
  days: 7 | 14;
  since: string;
  until: string;
  peopleTotal: number;
  daily: DemoDayPoint[];
  topPages: DemoCountRow[];
  topSources: DemoCountRow[];
};

export type DemoSnapshot = {
  from: string;
  verifiedAgents14d: number;
  claimedAgents14d: number;
  unconfirmedBrowsers14d: number;
  windows: Record<7 | 14, DemoWindow>;
  agents: DemoAgentRow[];
  posts: DemoPostRow[];
};

type RawEdge = { audience: string; operator?: string; product?: string; n: number };
type RawDay = { day: string; path: string; ref?: string; referrer_host?: string; n: number };
type RawCounts = { from: string; edge: RawEdge[]; beacon_by_day: RawDay[] };
type RawPost = { path: string; title?: string; publishedAt?: string; label?: string };

function repoRoot(): string {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 8; i += 1) {
    if (existsSync(join(dir, "dashboard", "fixtures", "counts14.json"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error("Could not find dashboard/fixtures/counts14.json");
}

function summarizeWindow(rows: RawDay[], daysList: string[], days: 7 | 14): DemoWindow {
  const allowed = new Set(daysList.slice(-days));
  const byDay = new Map<string, number>();
  const byPage = new Map<string, number>();
  const bySource = new Map<string, number>();
  let peopleTotal = 0;

  for (const r of rows) {
    if (!allowed.has(r.day)) continue;
    peopleTotal += r.n;
    byDay.set(r.day, (byDay.get(r.day) ?? 0) + r.n);
    byPage.set(r.path, (byPage.get(r.path) ?? 0) + r.n);
    const src = (r.ref && r.ref.trim()) || (r.referrer_host && r.referrer_host.trim()) || "Direct";
    bySource.set(src, (bySource.get(src) ?? 0) + r.n);
  }

  const top = (m: Map<string, number>, cap: number): DemoCountRow[] =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, cap).map(([label, n]) => ({ label, n }));

  const daily = [...allowed].sort().map((day) => ({ day, people: byDay.get(day) ?? 0 }));
  return { days, since: daily[0]?.day ?? "", until: daily[daily.length - 1]?.day ?? "", peopleTotal, daily, topPages: top(byPage, 10), topSources: top(bySource, 8) };
}

export function loadDemoSnapshot(): DemoSnapshot {
  const root = repoRoot();
  const counts = JSON.parse(readFileSync(join(root, "dashboard", "fixtures", "counts14.json"), "utf8")) as RawCounts;
  const rawPosts = JSON.parse(readFileSync(join(root, "dashboard", "fixtures", "posts.json"), "utf8")) as RawPost[];
  const allDays = [...new Set(counts.beacon_by_day.map((r) => r.day))].sort();

  const agentMap = new Map<string, DemoAgentRow>();
  let verifiedAgents14d = 0;
  let claimedAgents14d = 0;
  let unconfirmedBrowsers14d = 0;

  for (const e of counts.edge) {
    if (e.audience === "verified-agent") verifiedAgents14d += e.n;
    else if (e.audience === "claimed-agent") claimedAgents14d += e.n;
    else if (e.audience === "unconfirmed-browser") unconfirmedBrowsers14d += e.n;
    else continue;

    if (e.audience === "verified-agent" || e.audience === "claimed-agent") {
      const band = e.audience === "verified-agent" ? "verified" : "claimed";
      const op = e.operator || "Unknown";
      const prod = e.product || "Unknown";
      const k = `${band}:${op}:${prod}`;
      const cur = agentMap.get(k);
      if (cur) cur.total += e.n;
      else agentMap.set(k, { operator: op, product: prod, band, total: e.n });
    }
  }

  const page14 = new Map<string, number>();
  for (const r of counts.beacon_by_day) page14.set(r.path, (page14.get(r.path) ?? 0) + r.n);
  const posts = rawPosts.map((p) => ({
    path: p.path,
    title: p.title || p.path,
    publishedAt: (p.publishedAt || "").slice(0, 10),
    label: p.label || "page",
    people14d: page14.get(p.path) ?? 0,
  }));

  return {
    from: counts.from,
    verifiedAgents14d,
    claimedAgents14d,
    unconfirmedBrowsers14d,
    windows: { 7: summarizeWindow(counts.beacon_by_day, allDays, 7), 14: summarizeWindow(counts.beacon_by_day, allDays, 14) },
    agents: [...agentMap.values()].sort((a, b) => b.total - a.total).slice(0, 10),
    posts,
  };
}
