import { useState as U, type ReactNode as R } from "react";
import { simulateJourneysTrace as run, type JourneyArea as JA, type JourneySimInput as JI, type JourneyToolName as JT, type JourneysWorkbenchData as W } from "../domain/journeys-trace";

type S = JI & { copied: "curl" | "agent" | null };
const AR: readonly JA[] = ["prose", "nav", "footer"], TL: readonly JT[] = ["php-check", "ladder"], BG = "bg-background", B = `border ${BG}`, H = "border-[var(--basalt-hair)]", E = "bg-[var(--basalt-elevated)]", CS = "cmd-scroll overflow-x-auto", C = "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2", G = "grid gap-2", M = "grid min-w-0", D = "text-muted-foreground", N = "telemetry-num", Q = "font-semibold", MV = "text-[var(--band-moved)]", VF = "text-[var(--band-verified)]", CL = "text-[var(--band-claimed)]";
const pn = (t: string, rt: R, b: string, rc = "") => <div className={`surface-basalt ${M} content-start border ${H} text-[var(--basalt-ink)]`}><div className={`${C} border-b ${H} px-3 py-2 text-[var(--basalt-muted)]`}><span>{t}</span><span className={rc}>{rt}</span></div><pre className={`${CS} p-3`}><code>{b}</code></pre></div>;

export function JourneysWorkbench({ data: d }: { data: W }) {
  const [st, ss] = U<S>({ ...d.defaults, copied: null });
  const set = (p: Partial<S>) => ss((v) => ({ ...v, copied: null, ...p }));
  const r = run(st), tn = r.ok ? VF : MV, vc = r.toolVerdict === "below_fix" ? MV : r.toolVerdict === "ok" ? VF : CL;
  const cp = (k: "curl" | "agent", x: string) => (navigator.clipboard?.writeText(x), set({ copied: k }), setTimeout(set, 1500, {}));
  const tg = <T extends string>(l: string, xs: readonly T[], cur: T, cols: string, fn: (v: T) => Partial<S>) => (
    <div className={G}><span className={D}>{l}</span><div className={`grid ${cols} gap-1`} role="group" aria-label={l}>{xs.map((x) => <button key={x} type="button" aria-pressed={cur === x} onClick={() => set(fn(x))} className={`border px-2 py-1 ${cur === x ? `border-foreground bg-card ${Q}` : D}`}>{x}</button>)}</div></div>
  );

  return <section className={`${M} gap-4 border bg-card p-4 font-mono text-xs`}>
<div className={`${C} border-b pb-3`}><h3 className={`font-heading text-base ${Q}`}>Three-plane journey simulator</h3><span className={`${N} ${D}`}>/internal · /links · /tools</span></div>
<div className={`${G} sm:grid-cols-2 lg:grid-cols-4`} role="group" aria-label="Journey scenarios">{d.presets.map((p) => { const a = st.presetId === p.id; return <button key={p.id} type="button" aria-pressed={a} onClick={() => set({ presetId: p.id, fromPath: p.fromPath, targetPath: p.targetPath, area: p.area, toolName: p.toolName, day: p.day })} className={`${G} content-between ${a ? `border-foreground ${B}` : "border"} p-2.5 text-left`}><div className={C}><span className={`font-heading text-sm ${Q}`}>{p.label}</span><span className={`border px-1 ${p.isCrawler ? CL : p.badge === "below_fix" ? MV : ""}`}>{p.badge}</span></div><div className={`truncate ${N} ${D}`}>{p.fromPath} -&gt; {p.targetPath}</div></button>; })}</div>
<div className={`${G} ${B} gap-3 p-3 lg:grid-cols-[1fr_1fr_1fr_auto_auto]`}>{([["fromPath", "from_path"], ["targetPath", "target_path"], ["day", "day (YYYY-MM-DD)"]] as const).map(([k, l]) => <label key={k} className={G}><span className={D}>{l}</span><input aria-label={l} value={st[k]} onChange={(e) => set({ presetId: "custom", [k]: e.target.value })} className={`${B} min-w-0 px-2 py-1`} /></label>)}{tg("Link area", AR, st.area, "grid-cols-3", (area) => ({ presetId: "custom", area }))}{tg("Proxied tool", TL, st.toolName, "grid-cols-2", (toolName) => ({ presetId: "custom", toolName }))}</div>
<div className={`${G} sm:grid-cols-4`}>{[["internal_hits", r.internalRecorded ? "1 row written" : "0 rows", r.internalRecorded ? VF : D], ["/api/v1/links", `HTTP ${r.linksStatus}`, tn], ["tool_events", st.toolName, ""], ["x-tool-outcome", r.toolVerdict, vc]].map(([k, v, c]) => <div key={k} className={`${G} ${B} p-2`}><span className={D}>{k}</span><span className={`truncate ${N} ${Q} ${c}`}>{v}</span></div>)}</div>
{r.errorHint && <div role="alert" className={`${B} border-current p-3 ${Q} ${MV}`}>{r.errorHint}</div>}
<div className={`${M} gap-4 lg:grid-cols-3`}>{pn("/api/v1/internal", r.internalRecorded ? "internal_hits +1" : "skipped", r.internalJson, `${N} ${r.internalRecorded ? VF : D}`)}{pn("/api/v1/links", r.linksStatus, r.linksJson, `${N} ${tn}`)}{pn("/api/v1/tools", r.toolVerdict, r.toolsJson, `${N} ${vc}`)}</div>
<div className={`${M} gap-4 lg:grid-cols-2`}>{pn("visit.js instrumentation", `area="${st.area}"`, r.visitSnippet, D)}{pn("Read API curl", <div className="grid grid-cols-2 gap-1">{([["curl", "Copy curl", r.curlSnippet], ["agent", "Copy agent prompt", r.agentPrompt]] as const).map(([k, l, x]) => <button key={k} type="button" onClick={() => cp(k, x)} className={`border ${H} ${E} px-2 py-0.5`}>{st.copied === k ? "Copied" : l}</button>)}</div>, r.curlSnippet)}</div>
  </section>;
}
