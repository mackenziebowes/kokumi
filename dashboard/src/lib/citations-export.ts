import type { Board } from "./aggregate.ts"
import { formatRatio, stateLabel, type CitationsReport } from "./citations.ts"
import { formatNumber, formatRange } from "./format.ts"

function clean(text: string): string {
  return text.replace(/\u2014/g, ", ").replace(/\u2013/g, "-")
}

function cell(text: string): string {
  return clean(text).replace(/\|/g, "\\|").replace(/\s+/g, " ").trim()
}

export function formatCitationsMarkdown(
  report: CitationsReport,
  board: Pick<Board, "site" | "source">,
): string {
  const src = board.source === "live" ? "Source: live from /api/v1/citations." : "Source: bundled fixture, not live data."
  const lines = [
    `# Per-page AI read vs. cited on ${board.site}, ${formatRange(report.from, report.to)}`,
    "",
    src,
  ]
  if (report.note) lines.push(`Note: ${clean(report.note)}`)
  if (report.meta) {
    lines.push(
      `Provenance: ranges_vintage=${report.meta.ranges_vintage}, twin_paths_folded=${formatNumber(report.meta.twin_paths_folded)}, claimed_quarantined=${formatNumber(report.meta.claimed_quarantined)}, causal_lag_days=${report.meta.causal_lag_days}.`,
    )
  }
  lines.push("")
  if (!report.rows.length) {
    lines.push("No page citation rows in this window.")
  } else {
    lines.push("| Page | Retrieval | Training | Confirmed | Likely max | Ratio | State | Claimed (quarantined) |")
    lines.push("| --- | ---: | ---: | ---: | ---: | --- | --- | ---: |")
    for (const r of report.rows) {
      lines.push(
        `| ${cell(r.canonical_path)} | ${formatNumber(r.verified_retrieval)} | ${formatNumber(r.verified_training)} | ${formatNumber(r.cited_confirmed)} | ${formatNumber(r.cited_likely_max)} | ${formatRatio(r.ratio)} | ${cell(stateLabel(r.state))} | ${formatNumber(r.claimed_reads)} |`,
      )
    }
  }
  return clean(lines.join("\n")) + "\n"
}
