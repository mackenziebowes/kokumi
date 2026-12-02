export type CampaignLinkSummary = {
  channel: string
  slug: string
  target_path: string
  utm_source: string
  utm_medium: string
  utm_campaign: string
  utm_content: string
  utm_term: string
  status: "active" | "archived"
  created_at: number
}

export type CampaignRow = {
  link_key: string
  path: string
  utm_source: string
  utm_medium: string
  utm_campaign: string
  utm_content: string
  edge_clicks: number
  preview_bots: number
  beacon_visits: number
  landing_rate: number | null
}

export type CampaignsReport = {
  from: string
  to: string
  days: number
  truncated: boolean
  links: CampaignLinkSummary[]
  campaigns: CampaignRow[]
}

export type CampaignsFeed =
  | { status: "loaded"; data: CampaignsReport }
  | { status: "unsupported"; note: string }
  | { status: "unavailable"; reason: string }

export const UNSUPPORTED_CAMPAIGNS_NOTE =
  "Worker predates /api/v1/campaigns; redeploy Worker to enable campaign links."

const num = (v: unknown): number => {
  const n = typeof v === "number" ? v : Number(v)
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : 0
}

function rec(v: unknown, what: string): Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error(`${what} is not an object`)
  return v as Record<string, unknown>
}

function rateOf(v: unknown): number | null {
  if (v === null || v === undefined) return null
  const n = typeof v === "number" ? v : Number(v)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export function parseCampaigns(value: unknown): CampaignsReport {
  const b = rec(value, "Campaigns")
  if (!Array.isArray(b.links) || !Array.isArray(b.campaigns)) {
    throw new Error("Campaigns is missing links or campaigns list")
  }
  return {
    from: String(b.from ?? ""),
    to: String(b.to ?? ""),
    days: num(b.days) || 14,
    truncated: b.truncated === true,
    links: b.links.map((item, i) => {
      const l = rec(item, `Campaign link ${i + 1}`)
      return {
        channel: String(l.channel ?? ""),
        slug: String(l.slug ?? ""),
        target_path: String(l.target_path ?? "/"),
        utm_source: String(l.utm_source ?? ""),
        utm_medium: String(l.utm_medium ?? ""),
        utm_campaign: String(l.utm_campaign ?? ""),
        utm_content: String(l.utm_content ?? ""),
        utm_term: String(l.utm_term ?? ""),
        status: l.status === "archived" ? "archived" : "active",
        created_at: num(l.created_at),
      }
    }),
    campaigns: b.campaigns.map((item, i) => {
      const r = rec(item, `Campaign row ${i + 1}`)
      return {
        link_key: String(r.link_key ?? ""),
        path: String(r.path ?? "/"),
        utm_source: String(r.utm_source ?? ""),
        utm_medium: String(r.utm_medium ?? ""),
        utm_campaign: String(r.utm_campaign ?? ""),
        utm_content: String(r.utm_content ?? ""),
        edge_clicks: num(r.edge_clicks),
        preview_bots: num(r.preview_bots),
        beacon_visits: num(r.beacon_visits),
        landing_rate: rateOf(r.landing_rate),
      }
    }),
  }
}

export function isMobileDropOff(row: CampaignRow): boolean {
  return row.edge_clicks >= 5 && row.landing_rate !== null && row.landing_rate < 0.65
}

export function formatLandingRate(rate: number | null): string {
  return rate === null ? "n/a" : `${Math.round(rate * 100)}%`
}

export function channelOfRow(row: CampaignRow): string {
  return row.link_key ? row.link_key.split("/")[0] || "" : row.utm_source
}

export function filterCampaignRows(
  rows: readonly CampaignRow[],
  channel: string,
  campaign: string,
): CampaignRow[] {
  return rows.filter((r) => {
    if (channel !== "all" && channelOfRow(r) !== channel) return false
    if (campaign !== "all" && r.utm_campaign !== campaign) return false
    return true
  })
}
