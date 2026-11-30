// A crude local Kokumi dashboard: reads the live read API and writes one static HTML page.
//   bun tools/dashboard.ts [days=7] [out=/tmp/kokumi-dashboard.html]
// The token stays on this machine (~/.config/kokumi/read-token); the page holds only counts.
import { renderPage } from "./dashboard-html.ts";

const days = Number(Bun.argv[2] ?? 7);
const out = Bun.argv[3] ?? "/tmp/kokumi-dashboard.html";
const token = (await Bun.file(`${process.env.HOME}/.config/kokumi/read-token`).text()).trim();
const site = "https://www.mackenziebowes.com";
const get = async (p: string) => {
  const r = await fetch(site + p, { headers: { authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error(`${p}: ${r.status}`);
  return r.json() as Promise<any>;
};
type Hit = { day: string; path: string; kind: string; ref: string; referrer_host: string; audience: string; operator: string; product: string; n: number };
const hits: Hit[] = (await get(`/api/v1/hits?limit=10000`)).hits;
const counts = await get(`/api/v1/counts?days=${days}`);
const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
const rows = hits.filter((h) => h.day >= since);

const who = (h: Hit) => (h.audience.includes("agent") ? "agent" : h.audience === "unconfirmed-browser" ? "browser" : "other");
const sum = (xs: Hit[]) => xs.reduce((a, h) => a + h.n, 0);
const group = (xs: Hit[], key: (h: Hit) => string) => {
  const m = new Map<string, number>();
  for (const h of xs) m.set(key(h), (m.get(key(h)) ?? 0) + h.n);
  return [...m].sort((a, b) => b[1] - a[1]);
};
const dayList = [...new Set(rows.map((h) => h.day))].sort();
const byDay = dayList.map((d) => {
  const xs = rows.filter((h) => h.day === d);
  return [d, sum(xs.filter((h) => who(h) === "browser")), sum(xs.filter((h) => who(h) === "agent")), sum(xs.filter((h) => who(h) === "other"))];
});
const pages = group(rows.filter((h) => h.kind === "page"), (h) => h.path).slice(0, 25).map(([p]) => {
  const xs = rows.filter((h) => h.path === p);
  const beacon = (counts.beacon as any[]).filter((b) => b.path === p).reduce((a, b) => a + b.n, 0);
  const twin = sum(rows.filter((h) => h.path === p + ".md"));
  return [p, sum(xs.filter((h) => who(h) === "browser")), beacon, sum(xs.filter((h) => who(h) === "agent")), twin];
});
const refs = group(rows.filter((h) => h.ref), (h) => `${h.ref}\u0000${h.path}`).map(([k, n]) => [...k.split("\u0000"), n]);
const referrers = group(rows.filter((h) => h.referrer_host), (h) => h.referrer_host);
const agents = group(rows.filter((h) => who(h) === "agent"), (h) => `${h.operator} ${h.product}\u0000${h.audience}`).map(([k, n]) => [...k.split("\u0000"), n]);
const agentPaths = group(rows.filter((h) => who(h) === "agent"), (h) => h.path).slice(0, 15);

const total = sum(rows);
const html = renderPage({
  days,
  total,
  browser: sum(rows.filter((h) => who(h) === "browser")),
  scriptRan: (counts.beacon as any[]).reduce((a, b) => a + b.n, 0),
  agent: sum(rows.filter((h) => who(h) === "agent")),
  byDay,
  pages,
  refs,
  referrers,
  agents,
  agentPaths,
});
await Bun.write(out, html);
console.log(out);
