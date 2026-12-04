import type { DemoSnapshot } from "./demo-fixture";

export type DualLensTab = "human" | "agent";

export type DualLensEvent =
  | { type: "select"; tab: DualLensTab }
  | { type: "toggle" };

export function reduceDualLens(tab: DualLensTab, event: DualLensEvent): DualLensTab {
  switch (event.type) {
    case "select":
      return event.tab;
    case "toggle":
      return tab === "human" ? "agent" : "human";
    default:
      throw new Error(`Unhandled dual-lens event: ${JSON.stringify(event)}`);
  }
}

export interface DualOperatorBar {
  product: string;
  total: number;
  pct: number;
  band: "verified" | "claimed";
}

export interface DualLensData {
  people14d: number;
  verifiedAi14d: number;
  claimedAi14d: number;
  peakDay: string;
  peakPeople: number;
  medianPeople: number;
  deltaLabel: string;
  topPostPath: string;
  topPostPeople: number;
  operators: DualOperatorBar[];
  sparkPoints: number[];
  cliJson: string;
}

function medianOf(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

export function buildDualLensData(snapshot: DemoSnapshot): DualLensData {
  const daily = snapshot.windows[14].daily;
  const counts = daily.map((d) => d.people);
  const medianPeople = Math.max(1, medianOf(counts));
  const peak = daily.reduce((best, cur) => (cur.people > best.people ? cur : best), daily[0] ?? { day: "", people: 0 });
  const deltaPct = Math.round(((peak.people - medianPeople) / medianPeople) * 100);
  const deltaLabel = `${deltaPct >= 0 ? "+" : ""}${deltaPct}% vs median`;

  const verified = snapshot.agents.filter((a) => a.band === "verified").slice(0, 3);
  const claimed = snapshot.agents.filter((a) => a.band === "claimed").slice(0, 1);
  const picked = [...verified, ...claimed];
  const maxOp = Math.max(1, ...picked.map((a) => a.total));
  const operators: DualOperatorBar[] = picked.map((a) => ({
    product: a.product,
    total: a.total,
    pct: Math.max(8, Math.round((a.total / maxOp) * 100)),
    band: a.band,
  }));

  const topPost = snapshot.posts.reduce(
    (best, cur) => (cur.people14d > best.people14d ? cur : best),
    snapshot.posts[0] ?? { path: "/", people14d: peak.people },
  );
  const payload = {
    status: "ok",
    window: `${peak.day} (completed UTC)`,
    readers: { count: peak.people, median_14d: medianPeople, delta: `${deltaPct >= 0 ? "+" : ""}${deltaPct}%` },
    top_mover: {
      path: topPost.path,
      people_14d: topPost.people14d,
      verified_ai_14d: snapshot.verifiedAgents14d,
      claimed_ai_14d: snapshot.claimedAgents14d,
    },
    meaning: `Day ${peak.day} beat the 14-day median (${medianPeople}/day) at ${peak.people} human readers across verified edge counts.`,
  };

  return {
    people14d: snapshot.windows[14].peopleTotal,
    verifiedAi14d: snapshot.verifiedAgents14d,
    claimedAi14d: snapshot.claimedAgents14d,
    peakDay: peak.day,
    peakPeople: peak.people,
    medianPeople,
    deltaLabel,
    topPostPath: topPost.path,
    topPostPeople: topPost.people14d,
    operators,
    sparkPoints: counts.slice(-7),
    cliJson: JSON.stringify(payload, null, 2),
  };
}
