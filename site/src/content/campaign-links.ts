import { buildCampaignLinksWorkbench } from "../domain/campaign-links-workbench";

export const campaignLinksPath = "/features/campaign-links";

export const campaignLinksLead =
  "Mint first-party /go/<channel>/<slug> redirects on your Worker + D1, capture 5 link UTM fields (4 rollup fields), isolate preview bots from edge clicks, and scrub ?_k= tokens without cookies.";

export const campaignLinksKeyFacts: readonly { label: string; value: string }[] = [
  { label: "First-party route", value: "/go/<channel>/<slug> on Worker + D1" },
  { label: "UTM capture", value: "5 link fields, 4 rollup columns (cookieless)" },
  { label: "Preview isolation", value: "Bots increment preview_bots, not edge_clicks" },
  { label: "Drop-off flag", value: "edge_clicks >= 5 and landing < 65%" },
];

export const redirectContractRows: readonly { event: string; trigger: string; outcome: string }[] = [
  { event: "Human /go/ click", trigger: "GET /go/<channel>/<slug> from a browser", outcome: "302 ?_k=<channel>/<slug>, +1 edge_clicks, no-store" },
  { event: "Link previewer", trigger: "GET /go/<channel>/<slug> from Twitterbot, Slackbot, Discordbot", outcome: "302 redirect without inflating clicks, +1 preview_bots" },
  { event: "Beacon _k scrub", trigger: "visit.js loads with ?_k=<channel>/<slug>", outcome: "Sends _k on POST /api/hit, +1 beacon_visits, replaceState scrub" },
  { event: "Organic ?utm_*", trigger: "Direct landing with ?utm_source=... and no /go/", outcome: "Records UTM rollup on POST /api/hit with null landing_rate" },
];

export const campaignLinksCliSnippet = [
  "kokumi link add x/launch --target /posts/launch --utm-source x --utm-medium social --utm-campaign dec-launch --utm-content thread-1",
  "kokumi campaigns --since 14d --channel x --format markdown",
].join("\n");

export const campaignLinksApiSnippet = [
  'curl -sS -X POST "https://example.com/api/v1/campaigns" \\',
  '  -H "Authorization: Bearer $WRITE_TOKEN" -H "Idempotency-Key: link-x-launch-1" \\',
  '  -H "Content-Type: application/json" \\',
  '  -d \'{"channel":"x","slug":"launch","target_path":"/posts/launch","utm_source":"x","utm_medium":"social","utm_campaign":"dec-launch","status":"active"}\'',
  'curl -sS -H "Authorization: Bearer $READ_TOKEN" "https://example.com/api/v1/campaigns?days=14"',
].join("\n");

export const campaignLinksFaqs: readonly { q: string; a: string }[] = [
  {
    q: "Why pass ?_k=<channel>/<slug> instead of keeping utm_* parameters in the URL?",
    a: "Shared URLs with utm_* leak tags across channels. Passing ?_k=<channel>/<slug> lets visit.js report it once on POST /api/hit and scrub _k via history.replaceState while keeping real params and #hash.",
  },
  {
    q: "How does Kokumi keep link previewers out of click counts?",
    a: "The Worker checks User-Agent and verified crawler status on /go/<channel>/<slug>. Twitterbot, Slackbot-LinkExpanding, Discordbot, LinkedInBot, WhatsApp, and facebookexternalhit increment preview_bots instead of edge_clicks.",
  },
  {
    q: "Why do organic ?utm_* rows show null for landing_rate?",
    a: "landing_rate divides beacon_visits by /go/ edge_clicks. Organic landings bypass /go/, so edge_clicks is 0 and landing_rate stays null.",
  },
];

export const campaignLinksRelated: readonly { href: string; label: string }[] = [
  { href: "/demo", label: "Interactive fixture demo" },
  { href: "/features/post-scorecard", label: "Post scorecard" },
  { href: "/docs/cli", label: "Agent CLI and skills" },
  { href: "/features/privacy", label: "Privacy architecture" },
];

export function campaignLinksMarkdown(): string {
  const wb = buildCampaignLinksWorkbench();
  const rate = (r: number | null) => (r === null ? "n/a" : `${Math.round(r * 1000) / 10}%`);
  return [
    "# Campaign links", "", campaignLinksLead, "",
    "## Key facts", "", ...campaignLinksKeyFacts.map((f) => `- **${f.label}:** ${f.value}`), "",
    `## Live 14-day fixture ledger (${wb.from} to ${wb.to}, ${wb.days}d)`, "",
    "| Link | Target | Campaign | Status | Edge clicks | Preview bots | Beacon visits | Landing rate |",
    "| --- | --- | --- | --- | ---: | ---: | ---: | ---: |",
    ...wb.entries.map((e) => `| ${e.linkKey || "(organic utm)"} | ${e.targetPath} | ${e.utmCampaign || e.utmSource} | ${e.status} | ${e.edgeClicks} | ${e.previewBots} | ${e.beaconVisits} | ${rate(e.landingRate)} |`),
    "", "## Redirect and beacon contract", "", "| Event | Trigger | Outcome |", "| --- | --- | --- |",
    ...redirectContractRows.map((r) => `| ${r.event} | ${r.trigger} | ${r.outcome} |`), "",
    "## CLI workflow", "", "```sh", campaignLinksCliSnippet, "```", "",
    "## Read and Write API", "", "```sh", campaignLinksApiSnippet, "```", "",
    "## Questions", "", ...campaignLinksFaqs.flatMap((f) => [`### ${f.q}`, "", f.a, ""]),
    "## Related", "", ...campaignLinksRelated.map((r) => `- [${r.label}](${r.href})`),
  ].join("\n").trim() + "\n";
}
