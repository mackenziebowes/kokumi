import { TrendingDownIcon, TrendingUpIcon } from "lucide-react"

import { MedianMeter } from "@/components/median-meter.tsx"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Board } from "@/lib/aggregate.ts"
import { formatCount, formatDay, formatNumber, formatRange, vsMedianLabel } from "@/lib/format.ts"

export function SectionCards({ board }: { board: Board }) {
  const complete = board.latestComplete
  const compared = complete && board.medianPeople > 0 ? complete.people - board.medianPeople : 0
  const top = board.referrers.find((row) => row.people > 0)
  const sites = board.referrers.filter((row) => row.people > 0).length

  return (
    <div
      id="overview"
      className="grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @4xl/main:grid-cols-4"
    >
      <Card className="@container/card">
        <CardHeader>
          <CardDescription className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-[var(--band-human-ink)]" aria-hidden="true" />
            People
          </CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {formatNumber(board.people)}
          </CardTitle>
          {complete && board.medianPeople > 0 ? (
            <CardAction>
              <Badge variant="outline">
                {compared >= 0 ? <TrendingUpIcon /> : <TrendingDownIcon />}
                {vsMedianLabel(complete.people, board.medianPeople)}
              </Badge>
            </CardAction>
          ) : null}
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">Script ran on a page.</div>
          <div className="text-muted-foreground">{formatRange(board.seriesFrom, board.seriesTo)}.</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Latest full day</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {complete ? formatNumber(complete.people) : "0"}
          </CardTitle>
          {complete ? (
            <CardAction>
              <Badge variant="outline">{formatDay(complete.day)}</Badge>
            </CardAction>
          ) : null}
        </CardHeader>
        <CardFooter className="flex-col items-start gap-2 text-sm">
          {complete && board.medianPeople > 0 ? (
            <MedianMeter day={complete.day} people={complete.people} median={board.medianPeople} />
          ) : (
            <div className="text-muted-foreground">No full day in this window.</div>
          )}
          {board.latestPartial ? (
            <div className="text-muted-foreground">
              {formatDay(board.latestPartial.day)} is {formatNumber(board.latestPartial.people)} so far.
            </div>
          ) : null}
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-[var(--band-verified-ink)]" aria-hidden="true" />
            Agents
          </CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {formatNumber(board.agents.total)}
          </CardTitle>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">
            <span className="text-[var(--band-verified-ink)]">{formatNumber(board.agents.verified)} verified</span>,{" "}
            <span className="text-[var(--band-claimed-ink)]">{formatNumber(board.agents.claimed)} claimed</span>.
          </div>
          <div className="text-muted-foreground">
            {formatRange(board.payloadFrom, board.payloadTo)}. No daily split in /counts.
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Referring sites</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {formatNumber(sites)}
          </CardTitle>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 font-medium">
            {top ? `${top.name} sent ${formatCount(top.people)} people.` : "No referrer on a person yet."}
          </div>
          <div className="text-muted-foreground">Nothing here says which hosts are new.</div>
        </CardFooter>
      </Card>
    </div>
  )
}
