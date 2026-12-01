import type { ReactNode } from "react"

import { MedianMeter } from "@/components/median-meter.tsx"
import type { Board } from "@/lib/aggregate.ts"
import { formatCount, formatDay, formatNumber, formatRange, vsMedianLabel } from "@/lib/format.ts"

function Tile({ label, dot, value, aside, children }: {
  label: string
  dot?: string
  value: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="dash-tile">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <span className="dash-label inline-grid grid-flow-col items-center justify-start gap-1.5">
          {dot ? <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" /> : null}
          {label}
        </span>
        {aside ? <span className="font-mono text-xs text-muted-foreground tabular-nums">{aside}</span> : null}
      </div>
      <span className="dash-tile-value">{value}</span>
      <div className="grid gap-1 text-sm">{children}</div>
    </div>
  )
}

export function SectionCards({ board }: { board: Board }) {
  const complete = board.latestComplete
  const top = board.referrers.find((row) => row.people > 0)
  const sites = board.referrers.filter((row) => row.people > 0).length

  return (
    <div id="overview" className="dash-tiles scroll-mt-28">
      <Tile
        label="People"
        dot="bg-[var(--band-human-ink)]"
        value={formatNumber(board.people)}
        aside={complete && board.medianPeople > 0 ? vsMedianLabel(complete.people, board.medianPeople) : undefined}
      >
        <span className="font-medium">Script ran on a page.</span>
        <span className="text-muted-foreground">{formatRange(board.seriesFrom, board.seriesTo)}.</span>
      </Tile>
      <Tile
        label="Latest full day"
        value={complete ? formatNumber(complete.people) : "0"}
        aside={complete ? formatDay(complete.day) : undefined}
      >
        {complete && board.medianPeople > 0 ? (
          <MedianMeter day={complete.day} people={complete.people} median={board.medianPeople} />
        ) : (
          <span className="text-muted-foreground">No full day in this window.</span>
        )}
        {board.latestPartial ? (
          <span className="text-muted-foreground">
            {formatDay(board.latestPartial.day)} is {formatNumber(board.latestPartial.people)} so far.
          </span>
        ) : null}
      </Tile>
      <Tile label="Agents" dot="bg-[var(--band-verified-ink)]" value={formatNumber(board.agents.total)}>
        <span className="font-medium">
          <span className="text-[var(--band-verified-ink)]">{formatNumber(board.agents.verified)} verified</span>,{" "}
          <span className="text-[var(--band-claimed-ink)]">{formatNumber(board.agents.claimed)} claimed</span>.
        </span>
        <span className="text-muted-foreground">
          {formatRange(board.payloadFrom, board.payloadTo)}. No daily split in /counts.
        </span>
      </Tile>
      <Tile label="Referring sites" value={formatNumber(sites)}>
        <span className="font-medium">
          {top ? `${top.name} sent ${formatCount(top.people)} people.` : "No referrer on a person yet."}
        </span>
        <span className="text-muted-foreground">Nothing here says which hosts are new.</span>
      </Tile>
    </div>
  )
}
