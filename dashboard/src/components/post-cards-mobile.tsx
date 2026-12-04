import { formatDay, formatNumber, vsMedianLabel } from "@/lib/format.ts"
import type { Checkpoint, PostLabel, PostScore } from "@/lib/post.ts"

export function clock(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(new Date(iso))
}

export function LabelTag({ label }: { label: PostLabel }) {
  return <span className="inline-block border px-1.5 py-0.5 font-mono text-xs">{label === "post" ? "Post" : label === "product" ? "Product" : "Offer"}</span>
}

// counted (a number, zero included), outside (the day is not in the payload) or undated.
export function DayCell({ point, median, align = "right" }: { point: Checkpoint; median: number; align?: "left" | "right" }) {
  const side = align === "right" ? "text-right" : "text-left"
  switch (point.state) {
    case "undated":
      return <span className={`block ${side} text-muted-foreground`}>No day</span>
    case "outside":
      return (
        <span className={`block ${side} text-muted-foreground`}>
          Outside
          <span className="block text-xs">{formatDay(point.day)}</span>
        </span>
      )
    case "counted":
      return (
        <span className={`block ${side} tabular-nums`}>
          {formatNumber(point.people)}
          <span className="block text-xs text-muted-foreground">
            {point.people === 0 ? "None counted" : vsMedianLabel(point.people, median)}
          </span>
        </span>
      )
    default:
      throw new Error(`Unhandled checkpoint state: ${JSON.stringify(point)}`)
  }
}

const CHECKPOINTS = [
  { key: "day1", label: "Day 1" },
  { key: "day7", label: "Day 7" },
  { key: "day30", label: "Day 30" },
] as const

export function PostCardsMobile({ posts, median, timeZone }: { posts: PostScore[]; median: number; timeZone: string }) {
  return (
    <ul className="grid gap-px border bg-[var(--border)] md:hidden" aria-label="Posts">
      {posts.map((post) => (
        <li key={`${post.path}\0${post.label}\0${post.publishedAt}`} className="grid gap-3 bg-[var(--card)] p-3">
          <div className="grid gap-1">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
              <span className="font-medium">{post.title}</span>
              <LabelTag label={post.label} />
            </div>
            <span className="truncate font-mono text-xs text-muted-foreground">{post.path}</span>
            <span className="text-xs text-muted-foreground">
              {post.publish.state === "undated"
                ? "No publish day"
                : `${formatDay(post.publish.day)}, ${clock(post.publishedAt, timeZone)} ${timeZone}`}
            </span>
          </div>
          <dl className="grid grid-cols-3 gap-px border bg-[var(--border)] text-sm">
            {CHECKPOINTS.map((c) => (
              <div key={c.key} className="grid gap-1 bg-[var(--card)] px-2 py-1.5">
                <dt className="dash-label">{c.label}</dt>
                <dd>
                  <DayCell point={post[c.key]} median={median} align="left" />
                </dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  )
}
