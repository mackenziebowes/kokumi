export type PostLabel = "post" | "product" | "offer";
export type PublishState = { state: "undated" } | { state: "dated"; day: string };
export type Span = { from: string; to: string };
export type CheckpointName = "day1" | "day7" | "day30";
export type MedianMark = "above" | "at" | "below" | "no-median";

export type Checkpoint =
  | { state: "undated"; name: CheckpointName }
  | { state: "outside"; name: CheckpointName; day: string; relation: "before" | "pending" }
  | {
      state: "counted";
      name: CheckpointName;
      day: string;
      people: number;
      againstMedian: MedianMark;
    };

export type DemoPostScore = {
  path: string;
  title: string;
  publishedAt: string;
  label: string;
  people14d: number;
  publish: PublishState;
  day1: Checkpoint;
  day7: Checkpoint;
  day30: Checkpoint;
};

const OFFSET: Record<CheckpointName, number> = { day1: 0, day7: 6, day30: 29 };
const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseDay(day: string): Date | null {
  const m = DAY_RE.exec(day);
  if (!m) return null;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

export function addDays(day: string, delta: number): string {
  const date = parseDay(day);
  if (!date) return day;
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

export function vancouverDay(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Vancouver",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function publishState(publishedAt: string): PublishState {
  const instant = new Date(publishedAt);
  if (Number.isNaN(instant.getTime())) return { state: "undated" };
  return { state: "dated", day: vancouverDay(instant) };
}

export function againstMedian(people: number, median: number): MedianMark {
  if (!(median > 0)) return "no-median";
  if (people > median) return "above";
  if (people < median) return "below";
  return "at";
}

export function countsSpan(counts: { from?: string; beacon_by_day: { day: string }[] }): Span | null {
  const days = counts.beacon_by_day.map((r) => r.day).filter((d) => parseDay(d) !== null).sort();
  const from = counts.from && parseDay(counts.from) ? counts.from : days[0];
  const to = days[days.length - 1] ?? from;
  if (!from || !to || !parseDay(from) || !parseDay(to) || from > to) return null;
  return { from, to };
}

export function checkpoint(
  name: CheckpointName,
  publish: PublishState,
  span: Span | null,
  peopleOnDay: (day: string) => number,
  median: number,
): Checkpoint {
  if (publish.state === "undated") return { state: "undated", name };
  const day = addDays(publish.day, OFFSET[name]);
  if (!span || day < span.from || day > span.to) {
    const relation = !span || day > span.to ? "pending" : "before";
    return { state: "outside", name, day, relation };
  }
  const people = peopleOnDay(day);
  return { state: "counted", name, day, people, againstMedian: againstMedian(people, median) };
}

export function scoreDemoPosts(
  posts: readonly { path: string; title?: string; publishedAt?: string; label?: string }[],
  counts: { from?: string; beacon_by_day: { path: string; day: string; n: number }[] },
  medianPeople: number,
  page14: Map<string, number>,
): DemoPostScore[] {
  const span = countsSpan(counts);
  const byPathDay = new Map<string, number>();
  for (const row of counts.beacon_by_day) {
    const key = `${row.path}\0${row.day}`;
    const n = Number.isFinite(row.n) ? row.n : 0;
    byPathDay.set(key, (byPathDay.get(key) ?? 0) + n);
  }
  return posts.map((post) => {
    const rawPub = post.publishedAt || "";
    const publish = publishState(rawPub);
    const onDay = (day: string) => byPathDay.get(`${post.path}\0${day}`) ?? 0;
    const at = (name: CheckpointName) => checkpoint(name, publish, span, onDay, medianPeople);
    return {
      path: post.path,
      title: post.title || post.path,
      publishedAt: rawPub.slice(0, 10),
      label: post.label || "page",
      people14d: page14.get(post.path) ?? 0,
      publish,
      day1: at("day1"),
      day7: at("day7"),
      day30: at("day30"),
    };
  });
}
