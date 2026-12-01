import type { Post, PostLabel } from "./post.ts"

// Wire shapes of the collector's /api/v1/health and /api/v1/privacy (src/read/{health,privacy}.rs).
export type LimitLevel = "ok" | "near_limit" | "limit_reached"

export type QuotaGauge = { resource: string; used: number; limit: number; pct: number; level: LimitLevel }

export type LimitSnapshot = {
  level: LimitLevel
  dropped_writes: number
  last_drop_reason: string | null
  gauges: QuotaGauge[]
}

export type CanaryReport = { ok: boolean; checked: number; failures: string[] }

export type HealthReport = { canary: CanaryReport; limits: LimitSnapshot }

export type PrivacyRow = { name: string; keeps: string; omits: string }

export type PrivacyReport = { config: { raw_ip_opt_in: boolean }; rows: PrivacyRow[] }

export type Feed<T> = { state: "loaded"; data: T } | { state: "unavailable"; reason: string }

const LEVELS: readonly LimitLevel[] = ["ok", "near_limit", "limit_reached"]

function record(value: unknown, what: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${what} is not an object`)
  return value as Record<string, unknown>
}

function num(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value)
  return Number.isFinite(n) ? n : 0
}

function level(value: unknown, what: string): LimitLevel {
  if (LEVELS.includes(value as LimitLevel)) return value as LimitLevel
  throw new Error(`${what} level is ${JSON.stringify(value)}, expected ok, near_limit or limit_reached`)
}

export function parseHealth(value: unknown): HealthReport {
  const body = record(value, "Health")
  const canary = record(body.canary, "Health canary")
  const limits = record(body.limits, "Health limits")
  if (typeof canary.ok !== "boolean") throw new Error("Health canary has no ok flag")
  if (!Array.isArray(limits.gauges)) throw new Error("Health limits has no gauges list")
  return {
    canary: {
      ok: canary.ok,
      checked: num(canary.checked),
      failures: Array.isArray(canary.failures) ? canary.failures.map(String) : [],
    },
    limits: {
      level: level(limits.level, "Health limits"),
      dropped_writes: num(limits.dropped_writes),
      last_drop_reason: typeof limits.last_drop_reason === "string" ? limits.last_drop_reason : null,
      gauges: limits.gauges.map((g, i) => {
        const row = record(g, `Gauge ${i + 1}`)
        return {
          resource: String(row.resource ?? ""),
          used: num(row.used),
          limit: num(row.limit),
          pct: num(row.pct),
          level: level(row.level, `Gauge ${String(row.resource ?? i + 1)}`),
        }
      }),
    },
  }
}

export function parsePrivacy(value: unknown): PrivacyReport {
  const body = record(value, "Privacy")
  const config = record(body.config, "Privacy config")
  if (!Array.isArray(body.rows)) throw new Error("Privacy has no rows list")
  return {
    config: { raw_ip_opt_in: config.raw_ip_opt_in === true },
    rows: body.rows.map((r, i) => {
      const row = record(r, `Privacy row ${i + 1}`)
      return { name: String(row.name ?? ""), keeps: String(row.keeps ?? ""), omits: String(row.omits ?? "") }
    }),
  }
}

const LABELS: readonly PostLabel[] = ["post", "product", "offer"]

// /api/v1/posts sends snake_case `published_at`, which may be null. Fixtures use camelCase `publishedAt`.
export function parseApiPosts(value: unknown): { posts: Post[]; skipped: number; truncated: boolean } {
  const body = record(value, "Posts")
  if (!Array.isArray(body.posts)) throw new Error("Posts has no posts list")
  const posts: Post[] = []
  let skipped = 0
  for (const item of body.posts) {
    const row = item && typeof item === "object" ? (item as Record<string, unknown>) : {}
    const path = typeof row.path === "string" ? row.path : ""
    const label = row.label as PostLabel
    if (!path.startsWith("/") || !LABELS.includes(label)) {
      skipped += 1
      continue
    }
    const title = typeof row.title === "string" && row.title.trim() ? row.title : path
    const published = row.published_at ?? row.publishedAt
    posts.push({ path, title, publishedAt: typeof published === "string" ? published : "", label })
  }
  return { posts, skipped, truncated: body.truncated === true }
}

export function loaded<T>(data: T): Feed<T> {
  return { state: "loaded", data }
}

export function unavailable<T>(reason: string): Feed<T> {
  return { state: "unavailable", reason }
}
