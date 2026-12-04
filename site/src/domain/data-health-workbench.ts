export type HealthStateId =
  | "healthy" | "quiet_site" | "stale_beacon" | "no_beacons" | "canary_drift"
  | "truncated_data" | "near_limit" | "limit_exhausted" | "write_drop_detected";
export type LimitLevel = "ok" | "near_limit" | "limit_reached";
export type BannerState = "ok" | "warn" | "alert";
export interface HealthSimInput { browserEdgeHits: number; recentViews: number; hoursSinceLast: number | null; canaryOk: boolean; d1WritesPct: number; droppedWrites: number; truncated: boolean }
export interface HealthPreset { id: string; label: string; badge: string; isAlert: boolean; input: HealthSimInput }
export interface QuotaGauge { resource: string; used: number; limit: number; pct: number; level: LimitLevel }
export interface HealthSimResult { state: HealthStateId; exitCode: 0 | 3 | 5; exitName: "ok" | "health_alert" | "limit"; bannerState: BannerState; bannerText: string; meaning: string; nextCommand: string; workerJson: string; cliEnvelopeJson: string; gauges: readonly QuotaGauge[]; canaryChecked: number; canaryFailures: readonly string[] }
export interface DataHealthWorkbenchData { presets: readonly HealthPreset[]; defaults: HealthSimInput }

const D1 = 100000;
const FAIL = ["verified_gptbot: expected verified-agent, got claimed-agent"] as const;
const EXIT = { 0: "ok", 3: "health_alert", 5: "limit" } as const;
const C = ["health --site main", "verify --path /", "moved --since yesterday", "agents --since 24h", "moved --since yesterday --budget 2k"] as const;
const P: readonly HealthPreset[] = (
  [
    ["nov-25-outage", "Nov 25 outage", 3, 184, 0, null, true, 18],
    ["quiet-sunday", "Quiet Sunday", 0, 0, 0, null, true, 4],
    ["d1-near-limit", "D1 near limit", 5, 920, 780, 0, true, 82],
    ["canary-drift", "Canary drift", 3, 310, 260, 1, false, 24],
  ] as const
).map(([id, label, x, e, v, h, c, p]) => ({
  id, label, badge: `exit ${x}`, isAlert: x !== 0,
  input: { browserEdgeHits: e, recentViews: v, hoursSinceLast: h, canaryOk: c, d1WritesPct: p, droppedWrites: 0, truncated: false },
}));

const lvl = (p: number): LimitLevel => (p >= 95 ? "limit_reached" : p >= 75 ? "near_limit" : "ok");
const g = (resource: string, used: number, limit: number, pct = Math.min(100, Math.floor((used * 100) / limit))): QuotaGauge => ({ resource, used, limit, pct, level: lvl(pct) });
const o = (state: HealthStateId, exitCode: 0 | 3 | 5, bannerState: BannerState, bannerText: string, ci: number, meaning = bannerText) =>
  ({ state, exitCode, exitName: EXIT[exitCode], bannerState, bannerText, meaning, nextCommand: `kokumi ${C[ci]}` });
const j = (v: unknown) => JSON.stringify(v, null, 2);

export function simulateDataHealth(i: HealthSimInput): HealthSimResult {
  const { browserEdgeHits: e, recentViews: v, hoursSinceLast: h, canaryOk: ok, truncated: t, droppedWrites: d } = i;
  const p = Math.max(0, Math.min(100, Math.round(i.d1WritesPct)));
  const gauges: readonly QuotaGauge[] = [g("d1_writes_today", p * 1000, D1), g("d1_storage_bytes", 10485760, 524288000), g("worker_requests_est", Math.max(0, Math.round(e)), D1)];
  const failures = ok ? [] : [...FAIL];
  const level = lvl(p);
  const r = p >= 95 ? o("limit_exhausted", 5, "alert", `D1 writes ${p}% (limit reached).`, 0, `Free-plan limit reached (${p}%). Never auto-upgrades.`)
    : p >= 75 ? o("near_limit", 5, "warn", `D1 writes ${p}% (near limit).`, 0, `Near free-plan limit (${p}%). Never auto-upgrades.`)
    : d > 0 ? o("write_drop_detected", 3, "alert", `${d} D1 write(s) dropped (transient).`, 0)
    : !ok ? o("canary_drift", 3, "alert", `Canary failed 1/5: ${FAIL[0]}`, 3)
    : h === null || v === 0 ? (e === 0 ? o("quiet_site", 0, "ok", "Health OK (5/5 canary, 0 edge hits).", 2) : o("no_beacons", 3, "alert", `${e} edge hits, 0 beacons. Check script tag.`, 1))
    : h > 24 ? (e === 0 ? o("quiet_site", 0, "ok", `Health OK (${h}h since beacon, 0 edge hits).`, 2) : o("stale_beacon", 3, "alert", `Last beacon ${h}h ago despite ${e} edge hits.`, 1))
    : t ? o("truncated_data", 0, "ok", `Health OK (beacon ${h}h ago, 5,000-row API cap).`, 4)
    : o("healthy", 0, "ok", `Health OK (5/5 canary, beacon ${h}h ago, peak ${p}%).`, 2);
  const last_drop_reason = d > 0 ? (level === "limit_reached" ? "quota_exceeded" : "transient") : null;
  const workerJson = j({ canary: { ok, checked: 5, failures }, limits: { level, dropped_writes: d, last_drop_reason, gauges } });
  const cliEnvelopeJson = j({ schema_version: 1, command: "health", site: "main", data: { state: r.state, recent_views: v, browser_edge_hits: e, canary_ok: ok, truncated: t, meaning: r.meaning }, next: [r.nextCommand, "kokumi describe"], warnings: t ? ["Views response hit the 5,000-row API cap (truncated: true)."] : [] });
  return { ...r, workerJson, cliEnvelopeJson, gauges, canaryChecked: 5, canaryFailures: failures };
}

export const buildDataHealthWorkbench = (): DataHealthWorkbenchData => ({ presets: P, defaults: P[0].input });
