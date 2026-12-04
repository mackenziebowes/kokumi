import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadDemoSnapshot, type DemoPostRow } from "./demo-fixture";
import type { Checkpoint } from "./demo-posts";

export interface WorkbenchCheckpoint {
  name: "day1" | "day7" | "day30";
  label: "Day 1" | "Day 7" | "Day 30";
  state: "counted" | "pending" | "outside" | "undated";
  day: string | null;
  people: number | null;
  changePct: number | null;
  againstMedian: "above" | "at" | "below" | "no-median" | null;
}

export interface WorkbenchEntry {
  id: string;
  path: string;
  title: string;
  label: string;
  publishedAt: string;
  people14d: number;
  siteDailyMedian: number;
  isExample?: boolean;
  metaSnippet: string;
  cliCommand: string;
  cliJson: string;
  checkpoints: readonly [WorkbenchCheckpoint, WorkbenchCheckpoint, WorkbenchCheckpoint];
}

export interface ScorecardWorkbenchData {
  from: string;
  until: string;
  siteDailyMedian: number;
  entries: readonly WorkbenchEntry[];
}

const LABELS = { day1: "Day 1", day7: "Day 7", day30: "Day 30" } as const;

function rawPublishedMap(): Map<string, string> {
  for (const s of [dirname(fileURLToPath(import.meta.url)), process.cwd()]) {
    for (let d = s, i = 0; i < 8; i += 1, d = dirname(d)) {
      const f = join(d, "dashboard/fixtures/posts.json");
      if (!existsSync(f)) continue;
      const rows = JSON.parse(readFileSync(f, "utf8")) as { path: string; publishedAt?: string }[];
      return new Map(rows.filter((r) => r.publishedAt).map((r) => [r.path, r.publishedAt!]));
    }
  }
  return new Map();
}

function mapCp(cp: Checkpoint, med: number): WorkbenchCheckpoint {
  const b = { name: cp.name, label: LABELS[cp.name], day: null, people: null, changePct: null, againstMedian: null };
  switch (cp.state) {
    case "counted": {
      const changePct = med === 0 ? (cp.people > 0 ? 100 : 0) : Math.round(((cp.people - med) / med) * 100);
      return { ...b, state: "counted", day: cp.day, people: cp.people, changePct, againstMedian: cp.againstMedian };
    }
    case "outside": return { ...b, state: cp.relation === "pending" ? "pending" : "outside", day: cp.day };
    case "undated": return { ...b, state: "undated" };
    default: throw new Error("Bad cp");
  }
}

function toEntry(p: DemoPostRow, pubIso: string, med: number, id?: string, isExample?: boolean): WorkbenchEntry {
  const { path, title, label, publishedAt, people14d } = p;
  const cps = [mapCp(p.day1, med), mapCp(p.day7, med), mapCp(p.day30, med)] as const;
  const checkpoints = cps.map((c) => c.state === "counted"
    ? { state: "counted", name: c.name, day: c.day, people: c.people, median: med, change_pct: c.changePct, band: "likely-person" }
    : c.state === "undated" ? { state: "undated", name: c.name } : { state: c.state, name: c.name, day: c.day });
  const summary = cps.map((c) => c.state === "counted"
    ? `${c.name}: ${c.people} (${(c.changePct ?? 0) >= 0 ? `+${c.changePct}` : c.changePct}% vs median)`
    : c.state === "pending" ? `${c.name}: pending (${c.day})` : c.state === "outside" ? `${c.name}: outside window` : `${c.name}: undated`);
  const k = { untrusted: title, truncated: false };
  return {
    id: id ?? (path.slice(1).replace(/[^a-z0-9]+/gi, "-") || "post"),
    path, title, label, publishedAt, people14d, siteDailyMedian: med,
    ...(isExample ? { isExample } : {}),
    metaSnippet: `<meta name="kokumi:label" content="${label}">\n${pubIso ? `<meta name="kokumi:publishedAt" content="${pubIso}">\n` : ""}<meta name="kokumi:title" content="${title}">`,
    cliCommand: `kokumi post ${path} --site main --json`,
    cliJson: JSON.stringify({
      path: { untrusted: path, truncated: false }, title: k, label,
      ...(pubIso ? { published_at: pubIso } : {}), site_daily_median: med,
      checkpoints, meaning: `Site median is ${med}/day; ${summary.join(", ")}.`,
    }, null, 2),
    checkpoints: cps,
  };
}

export function buildScorecardWorkbench(): ScorecardWorkbenchData {
  const snap = loadDemoSnapshot();
  const win14 = snap.windows[14];
  const full = (win14.daily.length > 1 ? win14.daily.slice(0, -1) : win14.daily).map((d) => d.people).sort((a, b) => a - b);
  const m = Math.floor(full.length / 2);
  const med = !full.length ? 0 : full.length % 2 ? full[m]! : Math.round((full[m - 1]! + full[m]!) / 2);
  const rawPub = rawPublishedMap();
  const entries = snap.posts.map((p) => toEntry(p, rawPub.get(p.path) ?? (p.publishedAt ? `${p.publishedAt}T16:00:00Z` : ""), med));
  const u = (name: Checkpoint["name"]): Checkpoint => ({ state: "undated", name });
  entries.push(toEntry({
    path: "/notes/draft-post", title: "Unlabelled publish date example", label: "post", publishedAt: "", people14d: 0,
    publish: { state: "undated" }, day1: u("day1"), day7: u("day7"), day30: u("day30"),
  }, "", med, "undated-example", true));
  return { from: snap.from, until: win14.until, siteDailyMedian: med, entries };
}
