import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  formatAddCmd,
  simulateCampaignTrace,
  type CampaignLinksWorkbenchData,
  type CampaignWorkbenchEntry,
  type TraceCaller,
  type TraceResult,
} from "./campaign-links-trace";

export {
  simulateCampaignTrace,
  type CampaignLinksWorkbenchData,
  type CampaignWorkbenchEntry,
  type TraceCaller,
  type TraceResult,
};

type S = Record<string, string>;
type Row = S & { edge_clicks: number; preview_bots: number; beacon_visits: number; landing_rate: number | null };
type Fix = { from: string; to: string; days: number; links: S[]; campaigns: Row[] };

const UTM_FIELDS = ["source", "medium", "campaign", "content"] as const;

function loadCampaignsFixture(): Fix {
  for (let d = dirname(fileURLToPath(import.meta.url)), p = ""; d !== p; p = d, d = dirname(d)) {
    const f = join(d, "dashboard/fixtures/campaigns.json");
    if (existsSync(f)) return JSON.parse(readFileSync(f, "utf8")) as Fix;
  }
  throw new Error("campaigns.json not found");
}

export function buildCampaignLinksWorkbench(): CampaignLinksWorkbenchData {
  const { from, to, days, links, campaigns } = loadCampaignsFixture();
  const byKey = new Map(links.map((l) => [`${l.channel}/${l.slug}`, l]));
  return {
    from,
    to,
    days,
    entries: campaigns.map((r) => {
      const linkKey = r.link_key ?? "";
      const lk = byKey.get(linkKey);
      const org = !linkKey;
      const u = lk ?? r;
      const [ch = "", sl = ""] = lk ? [lk.channel, lk.slug] : [r.utm_source, r.utm_campaign];
      const tp = lk?.target_path ?? r.path ?? "";
      const [ec, pb, bv, lr] = [r.edge_clicks, r.preview_bots, r.beacon_visits, r.landing_rate];
      const utms = [...UTM_FIELDS.map((k) => u[`utm_${k}`] ?? ""), lk?.utm_term ?? ""];
      const wrapped = Object.fromEntries(
        ["link_key", "path", ...UTM_FIELDS.map((k) => `utm_${k}`)].map((k) => [
          k,
          { untrusted: r[k] ?? "", truncated: false },
        ]),
      );
      return {
        id: org ? `organic-${utms[0]}-${utms[2]}` : `${ch}-${sl}`,
        linkKey,
        channel: ch,
        slug: sl,
        targetPath: tp,
        status: org ? "organic" : (lk?.status as "active" | "archived"),
        utmSource: utms[0]!,
        utmMedium: utms[1]!,
        utmCampaign: utms[2]!,
        utmContent: utms[3]!,
        utmTerm: utms[4]!,
        edgeClicks: ec,
        previewBots: pb,
        beaconVisits: bv,
        landingRate: lr,
        flaggedDropOff: ec >= 5 && lr != null && lr < 0.65,
        cliAddCommand: formatAddCmd(ch, sl, tp, utms),
        cliCampaignsCommand: `kokumi campaigns --since ${days}d${org ? "" : ` --channel ${ch}`} --json`,
        cliJson: JSON.stringify(
          {
            schema_version: 1,
            command: "campaigns",
            data: {
              from,
              to,
              days,
              truncated: false,
              rows: [{ ...wrapped, edge_clicks: ec, preview_bots: pb, beacon_visits: bv, landing_rate: lr }],
            },
          },
          null,
          2,
        ),
      };
    }),
  };
}
