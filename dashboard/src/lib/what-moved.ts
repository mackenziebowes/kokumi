import type { Board } from "./aggregate.ts"
import { formatCount, formatDay, formatNumber, vsMedianLabel } from "./format.ts"

export type SignalTone = "moved" | "verified" | "claimed" | "human"

export type MovedSignal = {
  id: string
  tone: SignalTone
  label: string
  detail: string
}

export type ConfidenceSwatch = {
  tone: SignalTone
  label: string
  detail: string
}

export const CONFIDENCE_LEGEND: readonly ConfidenceSwatch[] = [
  { tone: "human", label: "People", detail: "Browser beacon" },
  { tone: "verified", label: "Verified AI", detail: "Operator IP list" },
  { tone: "claimed", label: "Claimed AI", detail: "User-Agent only" },
  { tone: "moved", label: "Moved", detail: "Breakout vs median" },
]

export function deriveWhatMoved(board: Board): MovedSignal[] {
  const out: MovedSignal[] = []
  const partialDay = board.latestPartial?.day
  const fullDays = board.series.filter((pt) => pt.day !== partialDay)
  const peak = fullDays.reduce((best, cur) => (cur.people > best.people ? cur : best), {
    day: "",
    people: -1,
    direct: 0,
    referred: 0,
  })

  if (peak.day && board.medianPeople > 0) {
    const ratio = peak.people / board.medianPeople
    out.push({
      id: "peak-day",
      tone: ratio >= 1.25 ? "moved" : "human",
      label: `${formatDay(peak.day)}: ${formatNumber(peak.people)} people`,
      detail: vsMedianLabel(peak.people, board.medianPeople),
    })
  }

  const topPage = board.pages.find((p) => p.path !== "/") ?? board.pages[0]
  if (topPage) {
    out.push({
      id: "top-page",
      tone: "human",
      label: topPage.path,
      detail: `${formatCount(topPage.people)} people · ${formatNumber(topPage.agents)} AI hits`,
    })
  } else if (board.referrers[0]) {
    const top = board.referrers[0]
    out.push({
      id: "top-referrer",
      tone: "human",
      label: top.name,
      detail: `${formatCount(top.people)} people · ${formatNumber(top.edge)} edge`,
    })
  }

  const verifiedShare = board.agents.total > 0 ? Math.round((board.agents.verified / board.agents.total) * 100) : 0
  const topAgent = board.agentProducts[0]
  out.push({
    id: "agent-mix",
    tone: board.agents.verified >= board.agents.claimed ? "verified" : "claimed",
    label: `${verifiedShare}% verified AI`,
    detail: topAgent
      ? `${topAgent.product} leads (${formatNumber(topAgent.n)} hits)`
      : `${formatNumber(board.agents.claimed)} claimed only`,
  })

  return out
}
