import { useState } from "react"

import { CampaignRows, RegisteredLinksList } from "@/components/campaigns-table.tsx"
import { CopyProofButton } from "@/components/copy-proof-button.tsx"
import type { Board } from "@/lib/aggregate.ts"
import {
  channelOfRow,
  filterCampaignRows,
  isMobileDropOff,
  type CampaignsReport,
} from "@/lib/campaigns.ts"
import { formatNumber } from "@/lib/format.ts"
import { formatCampaignsMarkdown, proofJson } from "@/lib/proof-export.ts"

function LoadedCampaigns({ report, board }: { report: CampaignsReport; board: Board }) {
  const [channel, setChannel] = useState("all")
  const [campaign, setCampaign] = useState("all")
  const channels = [...new Set(report.campaigns.map(channelOfRow).filter(Boolean))].sort()
  const campaigns = [...new Set(report.campaigns.map((r) => r.utm_campaign).filter(Boolean))].sort()
  const rows = filterCampaignRows(report.campaigns, channel, campaign)
  const dropOffs = rows.filter(isMobileDropOff).length
  const totalEdge = rows.reduce((s, r) => s + r.edge_clicks, 0)
  const totalBots = rows.reduce((s, r) => s + r.preview_bots, 0)
  const totalBeacons = rows.reduce((s, r) => s + r.beacon_visits, 0)

  return (
    <div className="grid gap-4">
      <div className="dash-tiles">
        {[
          ["Edge Clicks", formatNumber(totalEdge), "Human redirects before page JS runs"],
          ["Preview Bots", formatNumber(totalBots), "Link previewers kept out of click counts"],
          ["Beacon Landings", formatNumber(totalBeacons), "JS-verified landings with _k or UTMs"],
          ["Drop-Off Flags", formatNumber(dropOffs), "Links with >= 5 clicks and < 65% landing rate"],
        ].map(([label, value, hint]) => (
          <div key={label} className="dash-tile">
            <span className="dash-label">{label}</span>
            <span className="dash-tile-value text-2xl tabular-nums">{value}</span>
            <span className="text-xs text-muted-foreground">{hint}</span>
          </div>
        ))}
      </div>

      <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:max-w-md">
          <label className="grid gap-1 text-xs font-mono">
            <span className="dash-label">Channel</span>
            <select value={channel} onChange={(e) => setChannel(e.target.value)} className="border border-[var(--border)] bg-[var(--card)] px-2 py-1">
              <option value="all">All channels</option>
              {channels.map((ch) => <option key={ch} value={ch}>{ch}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-mono">
            <span className="dash-label">Campaign</span>
            <select value={campaign} onChange={(e) => setCampaign(e.target.value)} className="border border-[var(--border)] bg-[var(--card)] px-2 py-1">
              <option value="all">All campaigns</option>
              {campaigns.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>
        <div className="grid grid-flow-col justify-end gap-2">
          <CopyProofButton format="Markdown" what="campaigns proof" text={() => formatCampaignsMarkdown(report, board)} />
          <CopyProofButton format="JSON" what="campaigns proof" text={() => proofJson({ site: board.site, source: board.source, ...report })} />
        </div>
      </div>

      <CampaignRows rows={rows} />
      <RegisteredLinksList links={report.links} />
    </div>
  )
}

export function CampaignsPanel({ board }: { board: Board }) {
  const feed = board.campaigns
  switch (feed.status) {
    case "unsupported":
      return <p className="dash-panel border border-dashed border-[var(--border)] p-4 text-sm text-muted-foreground" role="status">{feed.note}</p>
    case "unavailable":
      return <p className="dash-panel border border-dashed border-[var(--border)] p-4 text-sm text-muted-foreground" role="status">Campaigns unavailable: {feed.reason}</p>
    case "loaded":
      return <LoadedCampaigns report={feed.data} board={board} />
    default:
      throw new Error(`Unhandled campaigns feed: ${JSON.stringify(feed)}`)
  }
}
