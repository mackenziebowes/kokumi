// The static page for tools/dashboard.ts. Counts go in; the token does not.
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const table = (title: string, head: string[], body: (string | number)[][], note = "") =>
  `<section><h2>${title}</h2>${note ? `<p class="note">${note}</p>` : ""}<table><tr>${head.map((h, i) => `<th${i ? ' class="n"' : ""}>${h}</th>`).join("")}</tr>${
    body.length ? body.map((r) => `<tr>${r.map((c, i) => `<td${i ? ' class="n"' : ""}>${esc(String(c))}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${head.length}" class="note">none yet</td></tr>`
  }</table></section>`;

export function renderPage(input: {
  days: number;
  total: number;
  browser: number;
  scriptRan: number;
  agent: number;
  byDay: (string | number)[][];
  pages: (string | number)[][];
  refs: (string | number)[][];
  referrers: (string | number)[][];
  agents: (string | number)[][];
  agentPaths: (string | number)[][];
}): string {
  const { days, total, browser, scriptRan, agent, byDay, pages, refs, referrers, agents, agentPaths } = input;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kokumi dashboard</title><style>
:root{--bg:#fbfaf7;--fg:#1d1c1a;--muted:#6b6862;--line:#e3e0d8;--accent:#2f6f5e}
@media (prefers-color-scheme:dark){:root{--bg:#141413;--fg:#ecebe6;--muted:#9a978f;--line:#2c2b28;--accent:#7cc4ad}}
body{background:var(--bg);color:var(--fg);font:15px/1.45 system-ui,sans-serif;margin:0 auto;max-width:980px;padding:24px 16px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:15px;margin:28px 0 8px;color:var(--accent)}
.note{color:var(--muted);font-size:13px;margin:0 0 8px}
.stats{display:flex;gap:28px;flex-wrap:wrap;margin:16px 0}.stats b{display:block;font-size:26px}
table{border-collapse:collapse;width:100%;font-size:14px}td,th{border-bottom:1px solid var(--line);padding:5px 8px;text-align:left;overflow-wrap:anywhere}
.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}th{color:var(--muted);font-weight:500}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:0 32px}</style></head><body>
<h1>mackenziebowes.com, last ${days} days</h1>
<p class="note">From Kokumi's read API, ${new Date().toLocaleString()}. Browser = a browser user agent (may be a crawler). Script ran = the page's JavaScript reported in, so almost surely a person. Agent = named from its user agent; "verified" only when its IP is on the operator's published list.</p>
<div class="stats"><div><b>${total}</b>requests counted</div><div><b>${browser}</b>browser</div><div><b>${scriptRan}</b>script ran</div><div><b>${agent}</b>agent</div></div>
${table("By day", ["Day", "Browser", "Agent", "Other"], byDay.reverse())}
${table("Pages", ["Page", "Browser", "Script ran", "Agent", ".md twin"], pages, "Browser hits with no 'script ran' are probably crawlers.")}
<div class="grid">
${table("?ref= links", ["Tag", "Page", "Hits"], refs)}
${table("Referring sites", ["Site", "Hits"], referrers)}
${table("Agents", ["Agent", "Status", "Hits"], agents)}
${table("What agents read", ["Path", "Hits"], agentPaths)}
</div></body></html>`;
}
