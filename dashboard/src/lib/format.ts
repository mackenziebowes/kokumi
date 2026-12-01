const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
})

const numberFormat = new Intl.NumberFormat("en-US")
const oneDecimal = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 0,
})

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/

export function parseDay(day: string): Date | null {
  const match = DAY.exec(day)
  if (!match) return null
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
}

export function addDays(day: string, delta: number): string {
  const date = parseDay(day)
  if (!date) return day
  date.setUTCDate(date.getUTCDate() + delta)
  return date.toISOString().slice(0, 10)
}

// The calendar day of `now` in an IANA zone. Defaults to UTC, set by KOKUMI_TIMEZONE.
export function zonedDay(now: Date, timeZone = "UTC"): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now)
}

// Returns the zone when the runtime knows it, or null when it is not a valid IANA name.
export function checkTimeZone(timeZone: string): string | null {
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone })
    return timeZone
  } catch {
    return null
  }
}

export function formatDay(day: string): string {
  const date = parseDay(day)
  if (!date) return day
  return dayFormat.format(date)
}

export function formatRange(from: string, to: string): string {
  if (from === to) return formatDay(from)
  return `${formatDay(from)} to ${formatDay(to)}`
}

export function formatNumber(value: number): string {
  return numberFormat.format(value)
}

export function formatCount(value: number): string {
  return oneDecimal.format(value)
}

export function vsMedianLabel(value: number, medianValue: number): string {
  if (medianValue <= 0) return "No median yet"
  const pct = Math.round(((value - medianValue) / medianValue) * 100)
  if (pct === 0) return "At the median"
  const sign = pct > 0 ? "+" : ""
  return `${sign}${pct}% vs median`
}

export function eachDay(from: string, to: string): string[] {
  if (!parseDay(from) || !parseDay(to) || from > to) return []
  const days: string[] = []
  for (let day = from; day <= to && days.length < 400; day = addDays(day, 1)) {
    days.push(day)
  }
  return days
}

export function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1]! + sorted[mid]!) / 2
  }
  return sorted[mid]!
}
