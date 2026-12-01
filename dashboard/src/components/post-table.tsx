import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { formatCount, formatDay, formatNumber, vsMedianLabel } from "@/lib/format.ts"
import type { Checkpoint, PostLabel, PostScore } from "@/lib/post.ts"

function clock(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone }).format(new Date(iso))
}

export function PostTable({ posts, median, timeZone }: { posts: PostScore[]; median: number; timeZone: string }) {
  if (posts.length === 0) return null
  return (
    <section className="flex flex-col gap-3" aria-labelledby="posts-heading">
      <div>
        <h2 id="posts-heading" className="text-sm font-medium">
          Posts
        </h2>
        <p className="text-sm text-muted-foreground">
          Each row is a record: path, title, publish time and one label. Day 1 is the {timeZone} day of that
          time. Day 7 and day 30 are 6 and 29 days later. People are the beacon for that path on that day,
          against the median of full days in this range ({formatCount(median)}). Outside means that
          day is not in the counts payload. Zero means the day is in the payload and the beacon counted no one.
        </p>
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Path</TableHead>
              <TableHead>Published</TableHead>
              <TableHead>Label</TableHead>
              <TableHead className="text-right">Day 1</TableHead>
              <TableHead className="text-right">Day 7</TableHead>
              <TableHead className="text-right">Day 30</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.map((post) => (
              <TableRow key={`${post.path}\0${post.label}\0${post.publishedAt}`}>
                <TableCell>{post.title}</TableCell>
                <TableCell className="font-mono text-xs whitespace-nowrap">{post.path}</TableCell>
                <TableCell>
                  <Published post={post} timeZone={timeZone} />
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{labelText(post.label)}</Badge>
                </TableCell>
                <TableCell>
                  <DayCell point={post.day1} median={median} />
                </TableCell>
                <TableCell>
                  <DayCell point={post.day7} median={median} />
                </TableCell>
                <TableCell>
                  <DayCell point={post.day30} median={median} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  )
}

function Published({ post, timeZone }: { post: PostScore; timeZone: string }) {
  if (post.publish.state === "undated") return <span>No publish day</span>
  const time = clock(post.publishedAt, timeZone)
  return (
    <span className="block whitespace-nowrap">
      {formatDay(post.publish.day)}
      <span className="block text-xs text-muted-foreground">{time} {timeZone}</span>
    </span>
  )
}

function DayCell({ point, median }: { point: Checkpoint; median: number }) {
  if (point.state === "undated") return <span className="block text-right text-muted-foreground">No day</span>
  if (point.state === "outside") {
    return (
      <span className="block text-right text-muted-foreground">
        Outside
        <span className="block text-xs">{formatDay(point.day)}</span>
      </span>
    )
  }
  return (
    <span className="block text-right tabular-nums">
      {formatNumber(point.people)}
      <span className="block text-xs text-muted-foreground">{vsMedianLabel(point.people, median)}</span>
    </span>
  )
}

function labelText(label: PostLabel): string {
  if (label === "post") return "Post"
  if (label === "product") return "Product"
  return "Offer"
}
