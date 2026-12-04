export type TraceCaller = "human" | "preview-bot";

export interface CampaignWorkbenchEntry {
  id: string;
  linkKey: string;
  channel: string;
  slug: string;
  targetPath: string;
  status: "active" | "archived" | "organic";
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string;
  utmTerm: string;
  edgeClicks: number;
  previewBots: number;
  beaconVisits: number;
  landingRate: number | null;
  flaggedDropOff: boolean;
  cliAddCommand: string;
  cliCampaignsCommand: string;
  cliJson: string;
}

export interface CampaignLinksWorkbenchData {
  from: string;
  to: string;
  days: number;
  entries: readonly CampaignWorkbenchEntry[];
}

export type TraceResult =
  | {
      valid: true;
      channel: string;
      slug: string;
      targetPath: string;
      shortPath: string;
      callerHeader: string;
      edgeDelta: number;
      previewDelta: number;
      location: string;
      headers: readonly string[];
      scrubbedPath: string;
      cliAddCommand: string;
    }
  | { valid: false; error: string };

const SEG = /^[a-z0-9_-]{1,40}$/;
const UTM_KEYS = ["source", "medium", "campaign", "content", "term"] as const;
const TARGET_RE = /^(\/(?!\/)|https:\/\/(kokumi\.)?mackenziebowes\.com($|[/?#]))/i;

export function formatAddCmd(ch: string, sl: string, target: string, utms: readonly string[]): string {
  return (
    `kokumi link add ${ch}/${sl} --target ${target}` +
    UTM_KEYS.map((k, i) => (utms[i] ? ` --utm-${k} ${utms[i]}` : "")).join("")
  );
}

export function simulateCampaignTrace(p: {
  channel: string;
  slug: string;
  targetPath: string;
  caller: TraceCaller;
}): TraceResult {
  const ch = p.channel.trim().toLowerCase();
  const sl = p.slug.trim().toLowerCase();
  const target = p.targetPath.trim();
  if (!SEG.test(ch) || !SEG.test(sl)) {
    return { valid: false, error: "channel and slug must be 1..=40 chars [a-z0-9_-]" };
  }
  if (!target || target.length > 512 || /[\u0000-\u001f\u007f\\]/.test(target) || !TARGET_RE.test(target)) {
    return { valid: false, error: "target_path must be a relative /path or allowlisted origin" };
  }
  const [, before = "", hash = ""] = target.match(/^([^#]*)(#.*)?$/)!;
  const sep = /[?&]$/.test(before) ? "" : before.includes("?") ? "&" : "?";
  const location = `${before}${sep}_k=${ch}/${sl}${hash}`;
  const u = new URL(location, "https://k.l");
  u.searchParams.delete("_k");
  const qs = u.searchParams.toString();
  const bot = p.caller === "preview-bot";
  return {
    valid: true,
    channel: ch,
    slug: sl,
    targetPath: target,
    shortPath: `/go/${ch}/${sl}`,
    callerHeader: bot ? "Twitterbot/1.0" : "Mozilla/5.0 AppleWebKit/537.36",
    edgeDelta: bot ? 0 : 1,
    previewDelta: bot ? 1 : 0,
    location,
    headers: ["Cache-Control: no-store, private", "X-Robots-Tag: noindex"],
    scrubbedPath: `${u.pathname}${qs ? `?${qs}` : ""}${u.hash}`,
    cliAddCommand: formatAddCmd(ch, sl, target, [ch, "social", sl]),
  };
}
