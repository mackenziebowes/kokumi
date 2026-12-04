import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { scoreDemoPosts, type DemoPostScore } from "./demo-posts";
import { summarizeWindow, type RawDayRow } from "./demo-projections";

export type DemoDayPoint = { day: string; people: number };
export type DemoCountRow = { label: string; n: number };
export type DemoSlice = { day: string; path: string; source: string; n: number };
export type DemoAgentRow = { operator: string; product: string; band: "verified" | "claimed"; total: number; pageHits: number; twinHits: number; llmsHits: number };
export type DemoPostRow = DemoPostScore;
export type DemoWindow = { days: 7 | 14; since: string; until: string; peopleTotal: number; daily: DemoDayPoint[]; topPages: DemoCountRow[]; topSources: DemoCountRow[]; slices: DemoSlice[] };
export type DemoSnapshot = { from: string; verifiedAgents14d: number; claimedAgents14d: number; unconfirmedBrowsers14d: number; unrecognisedEdge14d: number; windows: Record<7 | 14, DemoWindow>; agents: DemoAgentRow[]; posts: DemoPostRow[] };

type RawEdge = { audience: string; kind?: string; operator?: string; product?: string; n: number };
type RawCounts = { from: string; edge: RawEdge[]; beacon_by_day: RawDayRow[] };
type RawPost = { path: string; title?: string; publishedAt?: string; label?: string };

function repoRoot(): string {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 8; i += 1) {
    if (existsSync(join(dir, "dashboard", "fixtures", "counts14.json"))) return dir;
    const p = dirname(dir);
    if (p === dir) break;
    dir = p;
  }
  throw new Error("Could not find dashboard/fixtures/counts14.json");
}

export function loadDemoSnapshot(): DemoSnapshot {
  const root = repoRoot();
  const counts = JSON.parse(readFileSync(join(root, "dashboard", "fixtures", "counts14.json"), "utf8")) as RawCounts;
  const rawPosts = JSON.parse(readFileSync(join(root, "dashboard", "fixtures", "posts.json"), "utf8")) as RawPost[];
  const allDays = [...new Set(counts.beacon_by_day.map((r) => r.day))].sort();
  const agents = new Map<string, DemoAgentRow>();
  const audienceTotals: Record<string, number> = {
    "verified-agent": 0,
    "claimed-agent": 0,
    "unconfirmed-browser": 0,
    unrecognised: 0,
  };

  for (const e of counts.edge) {
    if (e.audience in audienceTotals) audienceTotals[e.audience] += e.n;
    if (e.audience !== "verified-agent" && e.audience !== "claimed-agent") continue;
    const band = e.audience === "verified-agent" ? "verified" : "claimed";
    const op = e.operator || "Unknown", prod = e.product || "Unknown";
    const k = `${band}:${op}:${prod}`;
    const cur = agents.get(k) ?? { operator: op, product: prod, band, total: 0, pageHits: 0, twinHits: 0, llmsHits: 0 };
    cur.total += e.n;
    const kindKey = e.kind === "twin" ? "twinHits" : e.kind === "llms.txt" ? "llmsHits" : "pageHits";
    cur[kindKey] += e.n;
    agents.set(k, cur);
  }
  const verifiedAgents14d = audienceTotals["verified-agent"];
  const claimedAgents14d = audienceTotals["claimed-agent"];
  const unconfirmedBrowsers14d = audienceTotals["unconfirmed-browser"];
  const unrecognisedEdge14d = audienceTotals.unrecognised;

  const page14 = new Map<string, number>();
  for (const r of counts.beacon_by_day) page14.set(r.path, (page14.get(r.path) ?? 0) + r.n);
  const w7 = summarizeWindow(counts.beacon_by_day, allDays, 7);
  const w14 = summarizeWindow(counts.beacon_by_day, allDays, 14);
  const full = (w14.daily.length > 1 ? w14.daily.slice(0, -1) : w14.daily).map((d) => d.people).sort((a, b) => a - b);
  const m = Math.floor(full.length / 2);
  const med14 = !full.length ? 0 : full.length % 2 ? (full[m] ?? 0) : Math.round(((full[m - 1] ?? 0) + (full[m] ?? 0)) / 2);

  return {
    from: counts.from,
    verifiedAgents14d,
    claimedAgents14d,
    unconfirmedBrowsers14d,
    unrecognisedEdge14d,
    windows: { 7: w7, 14: w14 },
    agents: [...agents.values()].sort((a, b) => b.total - a.total),
    posts: scoreDemoPosts(rawPosts, counts, med14, page14),
  };
}
