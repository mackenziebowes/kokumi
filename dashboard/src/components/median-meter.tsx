import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
} from "@ui-sdk/react/meter"

import { formatCount, formatDay, formatNumber } from "@/lib/format.ts"

export function MedianMeter({
  day,
  people,
  median,
}: {
  day: string
  people: number
  median: number
}) {
  const ceiling = Math.max(median * 2, people, 1)
  const tick = Math.min(100, Math.max(0, (median / ceiling) * 100))

  return (
    <div className="w-full">
      <div className="relative">
        <Meter
          value={people}
          min={0}
          max={ceiling}
          getValueLabel={(value) =>
            `${formatNumber(value)} people on ${formatDay(day)}. The median full day is ${formatCount(median)}.`
          }
        >
          <MeterLabel className="sr-only">Latest full day against the median</MeterLabel>
          <MeterTrack className="h-1.5 overflow-hidden rounded-full bg-border">
            <MeterIndicator className="block h-full rounded-full bg-[var(--band-human-ink)]" />
          </MeterTrack>
        </Meter>
        <span
          aria-hidden="true"
          className="absolute -top-1 h-3.5 w-0.5 bg-[var(--band-claimed-ink)]"
          style={{ left: `${tick}%` }}
        />
      </div>
      <p className="mt-1.5 text-muted-foreground">
        Tick marks the median, {formatCount(median)}.
      </p>
    </div>
  )
}
