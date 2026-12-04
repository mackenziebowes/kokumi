import { useState, type ReactNode } from "react";
import type { ScorecardWorkbenchData as Data, WorkbenchCheckpoint as C } from "../domain/post-scorecard-workbench";

const B = "border border-border";
const CARD = `${B} bg-card`;
const BH = "border-[var(--basalt-hair)]";
const BI = "text-[var(--basalt-ink)]";
const BS = `${BH} bg-[var(--basalt-elevated)] ${BI}`;
const COLS = "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2";
const G = "grid gap-2";
const F = "font-mono text-xs";
const M = `${F} text-muted-foreground`;
const TN = "telemetry-num";
const TM = `${TN} ${M}`;
const GM = "grid min-w-0";
const CB = "grid content-between gap-2";
const BOX = `${CB} ${B} bg-background p-2.5`;
const H = "font-heading text-sm font-semibold";

function panel(t: string, r: ReactNode, c: string, cmd?: string) {
  return (
    <div className={`surface-basalt ${GM} content-start border ${BH} ${BI}`}>
      <div className={`${COLS} border-b ${BH} px-3 py-2 ${F} text-[var(--basalt-muted)]`}><span>{t}</span>{r}</div>
      {cmd && <div className={`border-b ${BS} px-3 py-2 ${F}`}><code>$ {cmd}</code></div>}
      <pre className={`cmd-scroll overflow-x-auto p-3 ${F} leading-6`}><code>{c}</code></pre>
    </div>
  );
}

function cell(c: C, f: string, m: number, x: number) {
  const { name: k, state: s, label: l, day: d, people, changePct: p, againstMedian: a } = c;
  if (s !== "counted") {
    const t = s === "pending" ? `Pending ${d?.slice(5)}` : s === "outside" ? `Before ${f.slice(5)}` : "Undated";
    return <div key={k} className={`${BOX} border-dashed ${M}`}><span>{l}</span><span>{t}</span></div>;
  }
  const n = people ?? 0;
  const pct = (v: number, cap = 100) => Math.min(cap, Math.round((v * 100) / x));
  const hi = a === "above";
  const tone = hi ? "text-[var(--band-human-ink)]" : "";
  const bar = hi ? "bg-[var(--band-human-ink)]" : a === "at" ? "bg-[var(--band-verified-ink)]" : "bg-muted-foreground";
  const dt = a === "no-median" || p == null ? "No median" : a === "at" || !p ? "At median" : `${p > 0 ? "+" : ""}${p}% vs median`;
  return (
    <div key={k} className={BOX}>
      <div className={`${COLS} ${M}`}><span>{l}</span><span className={TN}>{d?.slice(5)}</span></div>
      <div className={`${TN} font-mono text-lg font-semibold ${tone}`}>{n}</div>
      <div className={`relative h-2.5 ${CARD}`}>
        <div className={`h-full ${bar}`} style={{ width: `${pct(n)}%` }} />
        {m > 0 && <span className="absolute inset-y-0 border-l border-dashed border-[var(--band-claimed-ink)]" style={{ left: `${pct(m, 98)}%` }} aria-hidden />}
      </div>
      <div className={`${TN} ${F} ${tone}`}>{dt}</div>
    </div>
  );
}

export function PostScorecardWorkbench({ data }: { data: Data }) {
  const { from: f, until: u, siteDailyMedian: m, entries } = data;
  const [sel, setSel] = useState(0);
  const [ok, setOk] = useState(false);
  const e = entries[sel] ?? entries[0];
  if (!e) return null;
  const max = Math.max(m * 2, ...e.checkpoints.map((c) => c.people ?? 0), 1);
  const copy = () => { navigator.clipboard?.writeText(e.metaSnippet); setOk(true); setTimeout(() => setOk(false), 1500); };
  return (
    <section className={`${GM} gap-4 ${CARD} p-4`}>
      <div className={`${G} border-b border-border pb-3 sm:grid-cols-[1fr_auto]`}>
        <h3 className="font-heading text-base font-semibold">Live fixture scorecard workbench</h3>
        <div className={`grid grid-flow-col gap-4 ${TM}`}><span>{f} to {u}</span><span>Site median: {m}/day</span></div>
      </div>
      <div className={`${G} sm:grid-cols-2 lg:grid-cols-3`} role="group" aria-label="Fixture posts">
        {entries.map((x, i) => (
          <button key={x.id} type="button" aria-pressed={i === sel} onClick={() => (setSel(i), setOk(false))} className={`${CB} ${B} p-3 text-left ${i === sel ? "border-foreground bg-background" : "bg-card"}`}>
            <div className={COLS}><span className={H}>{x.title}</span><span className={`${CARD} px-1.5 ${F}`}>{x.label}</span></div>
            <div className={`${COLS} ${TM}`}><span>{x.publishedAt || "Undated"}</span><span>{x.isExample ? "Example" : `${x.people14d} / 14d`}</span></div>
          </button>
        ))}
      </div>
      <div className={`${GM} gap-4 lg:grid-cols-2`}>
        <div className={`${GM} content-start gap-4`}>
          {panel("Emitted HTML <meta> tags", <button type="button" onClick={copy} className={`border ${BS} px-2 py-0.5 ${F}`}>{ok ? "Copied" : "Copy"}</button>, e.metaSnippet)}
          <div className={`${G} ${CARD} p-3`}>
            <div className={COLS}><span className={H}>Day 1 / Day 7 / Day 30 vs. median</span><span className={TM}>{e.people14d} people / 14d</span></div>
            <div className={`${G} sm:grid-cols-3`}>{e.checkpoints.map((c) => cell(c, f, m, max))}</div>
          </div>
        </div>
        {panel("CLI kokumi post JSON output", <span className="truncate text-[var(--band-verified)]">{e.path}</span>, e.cliJson, e.cliCommand)}
      </div>
    </section>
  );
}
