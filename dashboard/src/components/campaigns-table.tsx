import { formatLandingRate, isMobileDropOff, type CampaignLinkSummary, type CampaignRow } from "@/lib/campaigns.ts"
import { formatNumber } from "@/lib/format.ts"

const COLS = "grid-cols-[minmax(10rem,1fr)_minmax(8rem,1fr)_minmax(9rem,1fr)_5.5rem_5.5rem_6rem_5.5rem]"

function UtmSummary({ row }: { row: CampaignRow }) {
  const parts = [row.utm_source, row.utm_medium, row.utm_campaign, row.utm_content].filter(Boolean)
  return <span className="truncate font-mono text-xs text-muted-foreground">{parts.join(" / ") || "-"}</span>
}

function DropBadge({ row }: { row: CampaignRow }) {
  if (!isMobileDropOff(row)) return null
  return (
    <span className="inline-block border border-[var(--band-moved)] px-1.5 py-0.5 font-mono text-xs uppercase text-[var(--band-moved)]">
      Drop-off
    </span>
  )
}

export function CampaignRows({ rows }: { rows: CampaignRow[] }) {
  if (!rows.length) {
    return <p className="border border-dashed border-[var(--border)] p-4 text-sm text-muted-foreground">No campaign rows match this filter.</p>
  }
  return (
    <>
      <div className="hidden md:grid border border-[var(--border)] bg-[var(--card)] overflow-x-auto">
        <div className={`grid ${COLS} gap-3 border-b border-[var(--border)] px-3 py-2 dash-label`}>
          <span>Link</span>
          <span>Target Path</span>
          <span>UTM Tuple</span>
          <span className="text-right">Edge Clicks</span>
          <span className="text-right">Preview Bots</span>
          <span className="text-right">Beacon Landings</span>
          <span className="text-right">Landing Rate</span>
        </div>
        {rows.map((row, idx) => (
          <div key={`${row.link_key}-${row.path}-${row.utm_campaign}-${idx}`} className={`grid ${COLS} items-center gap-3 border-b border-[var(--border)] last:border-b-0 px-3 py-2.5 text-sm`}>
            <div className="grid grid-flow-col items-center justify-start gap-2 min-w-0">
              <span className="truncate font-mono text-xs font-medium">{row.link_key ? `/go/${row.link_key}` : "(organic utm)"}</span>
              <DropBadge row={row} />
            </div>
            <span className="truncate font-mono text-xs">{row.path}</span>
            <UtmSummary row={row} />
            <span className="text-right font-mono tabular-nums">{formatNumber(row.edge_clicks)}</span>
            <span className="text-right font-mono tabular-nums text-muted-foreground">{formatNumber(row.preview_bots)}</span>
            <span className="text-right font-mono tabular-nums">{formatNumber(row.beacon_visits)}</span>
            <span className="text-right font-mono tabular-nums">{formatLandingRate(row.landing_rate)}</span>
          </div>
        ))}
      </div>
      <div className="grid gap-2 md:hidden">
        {rows.map((row, idx) => (
          <article key={`${row.link_key}-${row.path}-${idx}`} className="grid gap-2 border border-[var(--border)] bg-[var(--card)] p-3">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
              <div className="grid gap-0.5 min-w-0">
                <span className="truncate font-mono text-xs font-medium">{row.link_key ? `/go/${row.link_key}` : "(organic utm)"}</span>
                <span className="truncate font-mono text-xs text-muted-foreground">{row.path}</span>
              </div>
              <DropBadge row={row} />
            </div>
            <UtmSummary row={row} />
            <dl className="grid grid-cols-2 gap-px border border-[var(--border)] bg-[var(--border)]">
              {[
                ["Edge Clicks", formatNumber(row.edge_clicks)],
                ["Preview Bots", formatNumber(row.preview_bots)],
                ["Beacon Landings", formatNumber(row.beacon_visits)],
                ["Landing Rate", formatLandingRate(row.landing_rate)],
              ].map(([label, val]) => (
                <div key={label} className="grid gap-0.5 bg-[var(--card)] px-2 py-1.5">
                  <dt className="dash-label">{label}</dt>
                  <dd className="font-mono text-xs tabular-nums">{val}</dd>
                </div>
              ))}
            </dl>
          </article>
        ))}
      </div>
    </>
  )
}

export function RegisteredLinksList({ links }: { links: CampaignLinkSummary[] }) {
  if (!links.length) return null
  return (
    <div className="grid gap-2 border border-[var(--border)] bg-[var(--card)] p-3">
      <h3 className="text-sm font-semibold">Registered /go/ links</h3>
      <ul className="grid gap-1.5 text-xs font-mono">
        {links.map((l) => (
          <li key={`${l.channel}/${l.slug}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-t border-[var(--border)] pt-1.5 first:border-t-0 first:pt-0">
            <span className="truncate">/go/{l.channel}/{l.slug} -&gt; {l.target_path}</span>
            <span className="border border-[var(--border)] px-1.5 py-0.5 uppercase">{l.status}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
