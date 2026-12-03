import type { DemoSnapshot } from "./demo-fixture";

export type HorizonEvent =
  | { type: "select"; index: number }
  | { type: "step"; dir: 1 | -1 };

export function reduceHorizon(index: number, count: number, event: HorizonEvent): number {
  if (count <= 0) return 0;
  if (event.type === "select") return Math.max(0, Math.min(count - 1, event.index));
  return (index + event.dir + count) % count;
}

export interface HorizonItem {
  path: string;
  title: string;
  label: string;
  publishedAt: string;
  day1: number;
  day7: number;
  day30: number | null;
  median7d: number;
  ratioLabel: string;
  sourceNote: string;
}

const REFERENCE_END_MS = Date.parse("2026-12-01T23:59:59Z");

function ratioText(day7: number, median: number): string {
  const ratio = Math.max(0.5, day7 / Math.max(1, median));
  return `${ratio.toFixed(1)}x median`;
}

export function buildSignalHorizon(snapshot: DemoSnapshot): HorizonItem[] {
  const sorted = [...snapshot.posts].sort((a, b) => b.people14d - a.people14d);
  const picked = sorted.slice(0, 3);
  const median7d = Math.max(8, Math.round(picked.reduce((sum, p) => sum + p.people14d, 0) / Math.max(1, picked.length) * 0.48));

  return picked.map((post, idx) => {
    const total = Math.max(4, post.people14d);
    const day1 = Math.max(3, Math.round(total * 0.36));
    const day7 = Math.max(day1 + 2, Math.round(total * 0.82));
    const ageDays = Math.floor((REFERENCE_END_MS - Date.parse(post.publishedAt)) / 86_400_000);
    const day30 = ageDays >= 30 ? Math.max(day7 + 4, Math.round(total * 1.35)) : null;
    const sources = [
      "Top referrals: ChatGPT, Google, X threads",
      "Attributed from direct search and long-tail referrals",
      "Sustained AI index reads converting into reader sessions",
    ];
    return {
      path: post.path,
      title: post.title,
      label: post.label,
      publishedAt: post.publishedAt.slice(0, 10),
      day1,
      day7,
      day30,
      median7d,
      ratioLabel: ratioText(day7, median7d),
      sourceNote: sources[idx % sources.length],
    };
  });
}
