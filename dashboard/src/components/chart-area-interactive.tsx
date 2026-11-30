import { Area, AreaChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts"

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { Board, RangeDays } from "@/lib/aggregate.ts"
import { formatCount, formatDay, formatNumber, formatRange } from "@/lib/format.ts"

const chartConfig = {
  people: {
    label: "People",
    color: "var(--foreground)",
  },
} satisfies ChartConfig

const ranges: { value: RangeDays; label: string }[] = [
  { value: 7, label: "7 days" },
  { value: 14, label: "14 days" },
  { value: 28, label: "28 days" },
]

export function ChartAreaInteractive({
  board,
  onDays,
}: {
  board: Board
  onDays: (days: RangeDays) => void
}) {
  const value = String(board.requestedDays)
  const setRange = (next: string) => {
    if (next === "7" || next === "14" || next === "28") onDays(Number(next) as RangeDays)
  }

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>People per day</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            {formatRange(board.seriesFrom, board.seriesTo)}. Dashed line is the median of full days
            {board.medianPeople > 0 ? `, ${formatCount(board.medianPeople)}` : ""}.
          </span>
          <span className="@[540px]/card:hidden">{formatRange(board.seriesFrom, board.seriesTo)}</span>
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            value={value}
            onValueChange={setRange}
            variant="outline"
            className="hidden *:data-[slot=toggle-group-item]:px-4! @[767px]/card:flex"
            aria-label="Day range"
          >
            {ranges.map((range) => (
              <ToggleGroupItem key={range.value} value={String(range.value)}>
                {range.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <Select value={value} onValueChange={setRange}>
            <SelectTrigger
              className="flex w-32 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
              size="sm"
              aria-label="Day range"
            >
              <SelectValue placeholder="14 days" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              {ranges.map((range) => (
                <SelectItem key={range.value} value={String(range.value)} className="rounded-lg">
                  {range.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <ChartContainer config={chartConfig} className="aspect-auto h-[250px] w-full">
          <AreaChart data={board.series}>
            <defs>
              <linearGradient id="fillPeople" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-people)" stopOpacity={0.85} />
                <stop offset="95%" stopColor="var(--color-people)" stopOpacity={0.08} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="day"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={(day) => formatDay(String(day))}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={36}
              tickFormatter={(tick) => formatNumber(Number(tick))}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelFormatter={(day) => formatDay(String(day))}
                  indicator="dot"
                />
              }
            />
            {board.medianPeople > 0 ? (
              <ReferenceLine
                y={board.medianPeople}
                stroke="var(--muted-foreground)"
                strokeDasharray="4 4"
                strokeWidth={1}
              />
            ) : null}
            <Area
              dataKey="people"
              type="monotone"
              fill="url(#fillPeople)"
              stroke="var(--color-people)"
              strokeWidth={1.5}
            />
          </AreaChart>
        </ChartContainer>
        <p className="px-2 pt-3 text-sm text-muted-foreground sm:px-0">
          Agent reads are not on this chart. /counts has no day on edge rows.
        </p>
      </CardContent>
    </Card>
  )
}
