import { useState as U, type ReactNode as R } from "react";
import { simulateDataHealth as run, type DataHealthWorkbenchData as D } from "../domain/data-health-workbench";

type I = D["defaults"];
const BG = "bg-background", BF = "border-foreground", BH = "border-[var(--basalt-hair)]", BE = "bg-[var(--basalt-elevated)]", CS = "cmd-scroll overflow-x-auto", C = "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2", G = "grid gap-2", GM = "grid min-w-0", TM = "text-muted-foreground", T = "telemetry-num", S = "font-semibold", BM = "text-[var(--basalt-muted)]", MV = "text-[var(--band-moved)]", CL = "text-[var(--band-claimed)]", BV = "text-[var(--band-verified)]", GL = `${G} sm:grid-cols-2 lg:grid-cols-4`, CMD = "kokumi health --site main";
const TN = { ok: BV, warn: CL, near_limit: CL, alert: MV, limit_reached: MV } as const;
const eq = (a: I, b: I) => Object.keys(a).every((k) => a[k as keyof I] === b[k as keyof I]);

function panel(t: string, rt: R, b: R, cmd?: string) {
  return <div className={`surface-basalt ${GM} content-start border ${BH} text-[var(--basalt-ink)]`}><div className={`${C} border-b ${BH} px-3 py-2 ${BM}`}>{t}{rt}</div>{cmd && <div className={`${CS} border-b ${BH} ${BE} px-3 py-2`}><code>$ {cmd}</code></div>}{typeof b === "string" ? <pre className={`${CS} p-3`}><code>{b}</code></pre> : b}</div>;
}

export function DataHealthWorkbench({ data: d }: { data: D }) {
  const [st, ss] = U<I>(d.defaults), [ok, setOk] = U(false), r = run(st), set = (p: Partial<I>) => (ss({ ...st, ...p }), setOk(false));
  const { browserEdgeHits: eh, hoursSinceLast: hl, canaryOk: co, d1WritesPct: dw, droppedWrites: dr } = st;
  const age = !st.recentViews || hl == null ? 0 : hl > 23 ? 2 : 1, exT = r.exitCode ? MV : BV, bnT = TN[r.bannerState];
  const g = (l: string, xs: [string, boolean, Partial<I>][], ar = l) => <div className={G}><span className={TM}>{l}</span><div className="grid grid-flow-col auto-cols-fr gap-1" role="group" aria-label={ar}>{xs.map(([k, a, p]) => <button key={k} type="button" aria-pressed={a} onClick={() => set(p)} className={`border p-1 ${a ? `${BF} bg-card ${S}` : TM}`}>{k}</button>)}</div></div>;

  return <section className={`${GM} gap-4 border bg-card p-4 font-mono text-xs`}>
<div className={`${C} border-b pb-3`}><h3 className={`font-heading text-base ${S}`}>Three-plane health simulator</h3><span className={`${T} ${TM}`}>GET /api/v1/health</span></div>
<div className={GL} role="group" aria-label="Health scenarios">{d.presets.map((p) => { const a = eq(st, p.input), x = p.input; return <button key={p.id} type="button" aria-pressed={a} onClick={() => set(x)} className={`${G} border p-3 text-left ${a ? `${BF} ${BG}` : ""}`}><div className={C}><span className={`font-heading text-sm ${S}`}>{p.label}</span><span className={`border px-1 ${p.isAlert ? MV : ""}`}>{p.badge}</span></div><div className={`${T} ${TM}`}>{x.browserEdgeHits}e, {x.d1WritesPct}%</div></button>; })}</div>
<div className={`${GL} border ${BG} gap-3 p-3`}>{g("Browser edge hits", [["0", !eh, { browserEdgeHits: 0 }], ["184", !!eh, { browserEdgeHits: 184 }]])}{g("Beacon age", [["none", !age, { recentViews: 0, hoursSinceLast: null }], ["1h", age === 1, { recentViews: 42, hoursSinceLast: 1 }], ["30h", age === 2, { recentViews: 42, hoursSinceLast: 30 }]])}{g("D1 daily writes", [["18%", dw < 80, { d1WritesPct: 18 }], ["82%", dw > 79 && dw < 95, { d1WritesPct: 82 }], ["96%", dw > 94, { d1WritesPct: 96 }]])}{g("Classifier & drops", [[`canary:${co ? "ok" : "fail"}`, !co, { canaryOk: !co }], [`drops:${dr}`, !!dr, { droppedWrites: dr ? 0 : 2 }]], "Canary and write drops")}</div>
<div className={`${G} sm:grid-cols-4`}>{[["state", r.state, bnT], ["cli exit", `${r.exitCode} ${r.exitName}`, exT], ["dashboard", r.bannerState, bnT], ["next step", r.nextCommand, ""]].map(([k, v, t]) => <div key={k} className={`${G} border ${BG} p-2`}><span className={TM}>{k}</span><span className={`truncate ${T} ${S} ${t}`}>{v}</span></div>)}</div>
{panel("Dashboard HealthBanner", <button type="button" onClick={() => (navigator.clipboard?.writeText(CMD), setOk(true), setTimeout(setOk, 1500, false))} className={`border ${BH} ${BE} px-2`}>{ok ? "Copied" : "Copy"}</button>, <div className={`${G} p-3`}><div className={`${G} grid-cols-[auto_1fr]`}><span className={`border px-1 ${bnT}`}>{r.bannerState}</span><span className={S}>{r.bannerText}</span></div><div className={BM}>{r.meaning}</div>{r.canaryFailures[0] && <div className={MV}>Canary: {r.canaryFailures.join(", ")}</div>}<div className={`${G} sm:grid-cols-3`}>{r.gauges.map((x) => <div key={x.resource} className={`${BE} px-2 py-1 ${T}`}>{x.resource} <span className={TN[x.level]}>{x.pct}%</span></div>)}</div></div>)}
<div className={`${GM} gap-4 lg:grid-cols-2`}>{panel("Worker /api/v1/health", <span className={`${T} ${bnT}`}>{r.state}</span>, r.workerJson)}{panel("CLI kokumi health", <span className={`${T} ${exT}`}>exit {r.exitCode} {r.exitName}</span>, r.cliEnvelopeJson, CMD)}</div>
  </section>;
}
