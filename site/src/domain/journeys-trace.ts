export type JourneyPresetId = "docs-to-deploy" | "nav-vs-prose" | "tool-below-fix" | "crawler-noise";
export type JourneyArea = "prose" | "nav" | "footer";
export type JourneyToolName = "php-check" | "ladder";
export interface JourneyPreset {
  id: JourneyPresetId; label: string; badge: string; fromPath: string; targetPath: string;
  area: JourneyArea; toolName: JourneyToolName; day: string; summary: string; isCrawler: boolean;
}
export interface JourneySimInput {
  presetId: JourneyPresetId | "custom"; fromPath: string; targetPath: string;
  area: JourneyArea; toolName: JourneyToolName; day: string;
}
export interface JourneySimResult {
  ok: boolean; badge: string; internalRecorded: boolean; linksStatus: 200 | 400;
  toolVerdict: "ok" | "below_fix" | "none"; internalJson: string; linksJson: string; toolsJson: string;
  visitSnippet: string; curlSnippet: string; agentPrompt: string; errorHint: string | null;
}
export interface JourneysWorkbenchData { presets: readonly JourneyPreset[]; defaults: JourneySimInput; }

const D0 = "2026-12-04", CURL = 'curl -sS -H "Authorization: Bearer $READ_TOKEN"';
const pp = (v: unknown) => JSON.stringify(v, null, 2);
const P: readonly JourneyPreset[] = ([
  ["docs-to-deploy", "Docs to deploy", "200 OK", "/docs/quickstart", "/deploy", "prose", "ladder", false, "Docs click to /deploy and /api/ladder."],
  ["nav-vs-prose", "Nav vs prose", "200 OK", "/posts/launch", "/pricing", "prose", "ladder", false, "Nav vs prose seen and clicked."],
  ["tool-below-fix", "Tool below fix", "below_fix", "/tools/php-check", "/docs/php-upgrade", "prose", "php-check", false, "Logs x-tool-outcome; strips header."],
  ["crawler-noise", "Crawler noise", "0 links", "/posts/launch", "/docs/cli", "footer", "ladder", true, "Counts Referer; bot skips visit.js."],
] as const).map(([id, label, badge, fromPath, targetPath, area, toolName, isCrawler, summary]) => ({
  id, label, badge, fromPath, targetPath, area, toolName, day: D0, summary, isCrawler,
}));
const norm = (s: string) => { const b = s.trim().split(/[?#]/, 1)[0] ?? ""; return (b[0] === "/" ? b : `/${b}`).slice(0, 200); };
const shift = (d: string, n: number) => { const [y = 2026, m = 12, k = 4] = d.split("-").map(Number); return new Date(Date.UTC(y, m - 1, k + n)).toISOString().slice(0, 10); };

export function buildJourneysWorkbench(): JourneysWorkbenchData {
  const { id: presetId, fromPath, targetPath, area, toolName, day } = P[0]!;
  return { presets: P, defaults: { presetId, fromPath, targetPath, area, toolName, day } };
}

export function simulateJourneysTrace(i: JourneySimInput): JourneySimResult {
  const fp = norm(i.fromPath), tp = norm(i.targetPath), day = i.day.trim(), ok = /^\d{4}-\d{2}-\d{2}$/.test(day);
  const sd = ok ? day : D0, from = shift(sd, -6), comp = `link:${tp}`;
  const bot = i.presetId === "crawler-noise", low = i.presetId === "tool-below-fix", nvp = i.presetId === "nav-vs-prose";
  const r = (view: string, area: JourneyArea, kind: string) => ({ view, path: fp, component: comp, area, kind, n: 1 });
  const links = bot ? [] : nvp ? [r("v1", "nav", "seen"), r("v1", "prose", "seen"), r("v1", "prose", "clicked"), r("v2", "nav", "clicked")] : [r("v4", i.area, "seen"), r("v4", i.area, "clicked")];
  const toolVerdict = bot ? "none" : low ? "below_fix" : "ok";
  const calls = bot ? [] : [{ tool: i.toolName, day: sd, verdict: toolVerdict, outcome: low ? "php-7.4" : i.toolName === "php-check" ? "php-8.3" : "ready", turnstile: "pass", audience: "unconfirmed-browser", n: low ? 7 : 5 }];
  const below_fix = low ? [{ tool: i.toolName, input: "legacy-shop.example", checks: 4, last_at: 1733270400000 }] : [];
  const api = "https://example.com/api/v1";
  return {
    ok, badge: !ok ? "HTTP 400" : low ? "below_fix" : bot ? "0 links" : "200 OK",
    internalRecorded: true, linksStatus: ok ? 200 : 400, toolVerdict,
    internalJson: pp({ from, truncated: false, internal: [{ day: sd, path: tp, from_path: fp, n: bot ? 42 : 9 }], note: "own-site Referer" }),
    linksJson: ok ? pp({ day, truncated: false, links, note: "link:/<path> per view" }) : '{"error":"day must be YYYY-MM-DD"}',
    toolsJson: pp({ from, note: "x-tool-outcome stripped", calls, below_fix }),
    visitSnippet: `<a href="${tp}" data-kokumi-event="${comp}" data-kokumi-area="${i.area}" data-kokumi-kind="seen" onclick='window.kokumi?.event("${comp}", { kind: "clicked", area: "${i.area}" })'>Go</a>\n<!-- POST /api/${i.toolName}: x-tool-outcome stripped -->`,
    curlSnippet: `${CURL} "${api}/internal?days=7"\n${CURL} "${api}/links?day=${day}"\n${CURL} "${api}/tools?days=7&tool=${i.toolName}"`,
    agentPrompt: `1. Fetch https://kokumi.mackenziebowes.com/features/journeys.md\n2. GET /api/v1/internal?days=7 (${fp} -> ${tp})\n3. GET /api/v1/links?day=${day}\n4. GET /api/v1/tools?days=7&tool=${i.toolName}`,
    errorHint: ok ? null : `GET /api/v1/links requires day=YYYY-MM-DD (got "${day}").`,
  };
}
