import type { Board } from "./aggregate.ts"
import { formatLandingRate, isMobileDropOff, type CampaignsReport } from "./campaigns.ts"
import { formatNumber, formatRange } from "./format.ts"

function clean(text: string): string {
  return text.replace(/\u2014/g, ", ").replace(/\u2013/g, "-")
}

function cell(text: string): string {
  return clean(text).replace(/\|/g, "\\|").replace(/\s+/g, " ").trim()
}

export function formatCampaignsMarkdown(
  report: CampaignsReport,
  board: Pick<Board, "site" | "source">,
): string {
  const src = board.source === "live" ? "Source: live from /api/v1/campaigns." : "Source: bundled fixture, not live data."
  const lines = [
    `# Campaign links and UTMs on ${board.site}, ${formatRange(report.from, report.to)}`,
    "",
    src,
    "",
  ]
  if (!report.campaigns.length) {
    lines.push("No campaign hits in this window.")
  } else {
    lines.push("| Link | Path | Campaign | Edge Clicks | Preview Bots | Beacon Landings | Landing Rate | Flag |")
    lines.push("| --- | --- | --- | ---: | ---: | ---: | ---: | --- |")
    for (const r of report.campaigns) {
      const link = r.link_key ? `/go/${r.link_key}` : "(organic utm)"
      const utms = [r.utm_source, r.utm_medium, r.utm_campaign, r.utm_content].filter(Boolean).join(" / ") || "-"
      const flag = isMobileDropOff(r) ? "drop-off" : "ok"
      lines.push(
        `| ${cell(link)} | ${cell(r.path)} | ${cell(utms)} | ${formatNumber(r.edge_clicks)} | ${formatNumber(r.preview_bots)} | ${formatNumber(r.beacon_visits)} | ${formatLandingRate(r.landing_rate)} | ${flag} |`,
      )
    }
  }
  return clean(lines.join("\n")) + "\n"
}
