import { Area, AreaChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { RANGE_DAYS, type Board, type DayPoint, type RangeDays } from "@/lib/aggregate.ts"
import type { BoardFilter } from "@/lib/board-filter.ts"
import { formatCount, formatDay, formatNumber, formatRange } from "@/lib/format.ts"

const chartConfig = {
  people: { label: "People", color: "var(--band-human-ink)" },
} satisfies ChartConfig

export function ChartAreaInteractive({
  board,
  series,
  filter,
  onDays,
  onDay,
}: {
  board: Board
  series: DayPoint[]
  filter: BoardFilter
  onDays: (days: RangeDays) => void
  onDay: (day: string) => void
}) {
  const scope = filter.kind === "path" ? `: ${filter.path}` : filter.kind === "source" ? `: from ${filter.source}` : ""
  const median = filter.kind === "none" || filter.kind === "day" ? board.medianPeople : 0

  return (
    <section aria-labelledby="chart-heading" className="dash-panel grid gap-4 p-4">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="grid min-w-0 gap-1">
          <h2 id="chart-heading" className="truncate text-base font-semibold">
            People per day{scope}
          </h2>
          <p className="text-sm text-muted-foreground">
            {formatRange(board.seriesFrom, board.seriesTo)}.
            {median > 0 ? ` Dashed line marks the full-day median (${formatCount(median)}).` : ""} Click a day to filter by it.
          </p>
        </div>
        <div role="group" aria-label="Day range" className="grid grid-cols-3 border">
          {RANGE_DAYS.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={board.requestedDays === d}
              onClick={() => onDays(d)}
              className="border-l px-3 py-1.5 text-sm first:border-l-0 hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            >
              {d} days
            </button>
          ))}
        </div>
      </div>
      <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
        <AreaChart
          data={series}
          onClick={(state) => {
            const day = state?.activeLabel
            if (typeof day === "string") onDay(day)
          }}
          className="cursor-pointer"
        >
          <defs>
            <linearGradient id="fillPeople" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-people)" stopOpacity={0.85} />
              <stop offset="95%" stopColor="var(--color-people)" stopOpacity={0.08} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} minTickGap={32} tickFormatter={(day) => formatDay(String(day))} />
          <YAxis tickLine={false} axisLine={false} width={36} tickFormatter={(tick) => formatNumber(Number(tick))} />
          <ChartTooltip cursor={false} content={<ChartTooltipContent labelFormatter={(day) => formatDay(String(day))} indicator="dot" />} />
          {median > 0 ? <ReferenceLine y={median} stroke="var(--band-claimed-ink)" strokeDasharray="4 4" strokeWidth={1.25} /> : null}
          {filter.kind === "day" ? <ReferenceLine x={filter.day} stroke="var(--vermilion)" strokeWidth={2} /> : null}
          <Area dataKey="people" type="monotone" fill="url(#fillPeople)" stroke="var(--color-people)" strokeWidth={1.75} isAnimationActive={false} />
        </AreaChart>
      </ChartContainer>
      <p className="text-sm text-muted-foreground">Agent reads appear under Agents. /counts omits daily edge splits.</p>
    </section>
  )
}
