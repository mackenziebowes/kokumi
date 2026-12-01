import { addDays, parseDay, zonedDay } from "./format.ts"

export const POST_LABELS = ["post", "product", "offer"] as const
export type PostLabel = (typeof POST_LABELS)[number]

export type Post = {
  path: string
  title: string
  publishedAt: string
  label: PostLabel
}

export type PublishState = { state: "undated" } | { state: "dated"; day: string }

export type Span = { from: string; to: string }

export type CheckpointName = "day1" | "day7" | "day30"

export type MedianMark = "above" | "at" | "below" | "no-median"

export type Checkpoint =
  | { state: "undated"; name: CheckpointName }
  | { state: "outside"; name: CheckpointName; day: string }
  | {
      state: "counted"
      name: CheckpointName
      day: string
      people: number
      againstMedian: MedianMark
    }

export type PostScore = Post & {
  publish: PublishState
  day1: Checkpoint
  day7: Checkpoint
  day30: Checkpoint
}

const OFFSET: Record<CheckpointName, number> = { day1: 0, day7: 6, day30: 29 }

type DayRow = { path: string; day: string; n: number }

export function publishState(publishedAt: string, timeZone = "UTC"): PublishState {
  const instant = new Date(publishedAt)
  if (Number.isNaN(instant.getTime())) return { state: "undated" }
  return { state: "dated", day: zonedDay(instant, timeZone) }
}

export function againstMedian(people: number, median: number): MedianMark {
  if (!(median > 0)) return "no-median"
  if (people > median) return "above"
  if (people < median) return "below"
  return "at"
}

export function countsSpan(counts: { from?: string; beacon_by_day: { day: string }[] }): Span | null {
  const days = counts.beacon_by_day.map((row) => row.day).filter((day) => parseDay(day) !== null).sort()
  const from = counts.from && parseDay(counts.from) ? counts.from : days[0]
  const to = days.at(-1) ?? from
  if (!from || !to || !parseDay(from) || !parseDay(to) || from > to) return null
  return { from, to }
}

export function checkpoint(
  name: CheckpointName,
  publish: PublishState,
  span: Span | null,
  peopleOnDay: (day: string) => number,
  median: number,
): Checkpoint {
  if (publish.state === "undated") return { state: "undated", name }
  const day = addDays(publish.day, OFFSET[name])
  if (!span || day < span.from || day > span.to) return { state: "outside", name, day }
  const people = peopleOnDay(day)
  return { state: "counted", name, day, people, againstMedian: againstMedian(people, median) }
}

export function scorePosts(
  posts: readonly Post[],
  counts: { from?: string; beacon_by_day: DayRow[] },
  medianPeople: number,
  timeZone = "UTC",
): PostScore[] {
  const span = countsSpan(counts)
  const people = new Map<string, number>()
  for (const row of counts.beacon_by_day) {
    const key = `${row.path}\0${row.day}`
    people.set(key, (people.get(key) ?? 0) + countOf(row.n))
  }
  return posts.map((post) => {
    const publish = publishState(post.publishedAt, timeZone)
    const onDay = (day: string) => people.get(`${post.path}\0${day}`) ?? 0
    const at = (name: CheckpointName) => checkpoint(name, publish, span, onDay, medianPeople)
    return { ...post, publish, day1: at("day1"), day7: at("day7"), day30: at("day30") }
  })
}

export function parsePosts(value: unknown): Post[] {
  if (!Array.isArray(value)) throw new Error("Posts are a list of records")
  return value.map((row, index) => {
    if (!isPost(row)) {
      throw new Error(`Post ${index + 1} needs a path, a title, a publish time and one label`)
    }
    return { path: row.path, title: row.title, publishedAt: row.publishedAt, label: row.label }
  })
}

function isPost(value: unknown): value is Post {
  if (!value || typeof value !== "object") return false
  const row = value as Record<string, unknown>
  return (
    typeof row.path === "string" &&
    row.path.startsWith("/") &&
    typeof row.title === "string" &&
    row.title.trim() !== "" &&
    typeof row.publishedAt === "string" &&
    isLabel(row.label)
  )
}

function isLabel(value: unknown): value is PostLabel {
  return value === "post" || value === "product" || value === "offer"
}

function countOf(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}
