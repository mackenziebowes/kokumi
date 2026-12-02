import type { Board } from "./aggregate.ts"
import type { KindSums, Ledger } from "./agent-ledger.ts"
export { formatCampaignsMarkdown } from "./campaigns-export.ts"
export { formatCitationsMarkdown } from "./citations-export.ts"
import type { PrivacyReport } from "./feeds.ts"
import { formatCount, formatNumber, formatRange } from "./format.ts"
import { deriveWhatMoved } from "./what-moved.ts"

// Pure, deterministic exporters: the same board gives the same text. No clock, no token, no em dash.

function sourceLine(board: Pick<Board, "source">, route: string): string {
  return board.source === "live" ? `Source: live from ${route}.` : "Source: bundled fixture, not live data."
}

function kinds(k: KindSums): string {
  return `${formatNumber(k.page)} HTML page, ${formatNumber(k.twin)} .md twin, ${formatNumber(k.llms)} /llms.txt`
}

function clean(text: string): string {
  return text.replace(/\u2014/g, ", ").replace(/\u2013/g, "-")
}

export function formatWhatMovedMarkdown(board: Board): string {
  const lines = [
    `# What moved on ${board.site}, ${formatRange(board.seriesFrom, board.seriesTo)}`,
    "",
    sourceLine(board, "/api/v1/counts"),
    "",
    ...deriveWhatMoved(board).map((s) => `- **${s.label}**: ${s.detail}`),
    "",
    `People: ${formatNumber(board.people)}. Median full day: ${formatCount(board.medianPeople)}.`,
    `Agents: ${formatNumber(board.agents.verified)} verified, ${formatNumber(board.agents.claimed)} claimed, over ${formatRange(board.payloadFrom, board.payloadTo)}.`,
  ]
  return clean(lines.join("\n")) + "\n"
}

function ledgerBlock(title: string, rule: string, ledger: Ledger): string[] {
  return [
    `## ${title}: ${formatNumber(ledger.kinds.total)}`,
    "",
    rule,
    "",
    `Reads: ${kinds(ledger.kinds)}.`,
    "",
    ...(ledger.crawlers.length
      ? ["| Crawler | Operator | Reads |", "| --- | --- | ---: |", ...ledger.crawlers.map((c) => `| ${c.product} | ${c.operator} | ${formatNumber(c.kinds.total)} |`)]
      : ["None in this window."]),
    "",
  ]
}

export function formatSponsorAiMarkdown(board: Board): string {
  const { verified, claimed, quarantine } = board.agentLedger
  const lines = [
    `# AI crawler reads on ${board.site}, ${formatRange(board.payloadFrom, board.payloadTo)}`,
    "",
    sourceLine(board, "/api/v1/counts"),
    "",
    ...ledgerBlock("IP-verified (published CIDR)", "The request IP was on the operator's published range list.", verified),
    ...ledgerBlock("Claimed (user-agent only)", "The user agent named the crawler and the IP was not on its list. Not proof.", claimed),
    "## Not counted as agents",
    "",
    `- Unconfirmed browser: ${formatNumber(quarantine.unconfirmedBrowser.total)} (${kinds(quarantine.unconfirmedBrowser)})`,
    `- Unrecognised: ${formatNumber(quarantine.unrecognised.total)} (${kinds(quarantine.unrecognised)})`,
  ]
  return clean(lines.join("\n")) + "\n"
}

function cell(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim()
}

export function formatPrivacyAuditMarkdown(privacy: PrivacyReport, board: Pick<Board, "site" | "source">): string {
  const lines = [
    `# Privacy audit for ${board.site}`,
    "",
    sourceLine(board, "/api/v1/privacy"),
    `Raw IP opt-in: ${privacy.config.raw_ip_opt_in ? "on" : "off"}.`,
    "",
    "| Table | Stored | Left out |",
    "| --- | --- | --- |",
    ...privacy.rows.map((r) => `| ${cell(r.name)} | ${cell(r.keeps)} | ${cell(r.omits)} |`),
  ]
  return clean(lines.join("\n")) + "\n"
}

export function proofJson(value: unknown): string {
  return clean(JSON.stringify(value, null, 2)) + "\n"
}

// The copy button's states. A timer sends "reset" 1800 ms after copied or failed.
export type CopyState = "idle" | "copied" | "failed"
export type CopyEvent = "copied" | "failed" | "reset"
export const COPY_RESET_MS = 1800

export function copyReducer(_state: CopyState, event: CopyEvent): CopyState {
  return event === "reset" ? "idle" : event
}
