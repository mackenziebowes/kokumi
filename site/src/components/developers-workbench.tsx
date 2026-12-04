import { useState as U, type ReactNode as R } from "react";
import { compileDevelopersSim as run, type DevWorkbenchData as D } from "../domain/developers-workbench";

const B = "border border-border", BG = "bg-background", BC = "bg-card", BH = "border-[var(--basalt-hair)]", BE = "bg-[var(--basalt-elevated)]", BF = "border-foreground", CS = "cmd-scroll overflow-x-auto", C = "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2", G = "grid gap-2", GM = "grid min-w-0", F = "font-mono text-xs", TM = "text-muted-foreground", M = `${F} ${TM}`, T = "telemetry-num", MV = "text-[var(--band-moved)]", MB = `border border-[var(--band-moved)] ${MV}`, BV = "text-[var(--band-verified)]", S = "font-semibold", BI = "text-[var(--basalt-ink)]", BM = "text-[var(--basalt-muted)]";

function panel(t: string, rt: R, c: string, rc?: string, cmd?: string) {
  return <div key={t} className={`surface-basalt ${GM} content-start border ${BH} ${BI}`}><div className={`${C} border-b ${BH} px-3 py-2 ${F} ${BM}`}><span>{t}</span><span className={`truncate ${rc ?? ""}`}>{rt}</span></div>{cmd && <div className={`${CS} border-b ${BH} ${BE} px-3 py-2 ${F}`}><code>{cmd}</code></div>}<pre className={`${CS} whitespace-pre-wrap p-3 ${F} leading-6`}><code>{c}</code></pre></div>;
}

export function DevelopersWorkbench({ data: d }: { data: D }) {
  const [st, ss] = U(d.defaults), [cp, setCp] = U<"snippet" | "agent" | null>(null);
  const r = run(st), stCls = r.isWarn ? MV : BV;
  const set = (p: Partial<typeof st>) => (ss({ ...st, ...p }), setCp(null));
  const copy = (k: "snippet" | "agent", txt: string) => (navigator.clipboard?.writeText(txt), setCp(k), setTimeout(setCp, 1500, null));

  return (
    <section className={`${GM} gap-4 ${B} ${BC} p-4`}>
      <div className={`${G} items-center border-b border-border pb-3 sm:grid-cols-[1fr_auto]`}>
        <h3 className={`font-heading text-base ${S}`}>Three-plane architecture and blast-radius probe</h3>
        <div className="grid grid-cols-2 gap-1.5">
          {([["snippet", "Copy snippet", r.setupSnippet], ["agent", "Copy agent prompt", r.agentPrompt]] as const).map(([k, lbl, txt]) => (
            <button key={k} type="button" onClick={() => copy(k, txt)} className={`border ${BH} bg-[var(--basalt)] px-2.5 py-1 ${F} ${BI} hover:${BE}`}>{cp === k ? "Copied" : lbl}</button>
          ))}
        </div>
      </div>

      <div className={`${G} sm:grid-cols-2 lg:grid-cols-4`} role="group" aria-label="Developer invariants">
        {d.invariants.map((x) => (
          <button key={x.id} type="button" aria-pressed={st.invariant === x.id} onClick={() => set({ invariant: x.id })} className={`${G} content-between ${B} p-3 text-left ${st.invariant === x.id ? `${BF} ${BG}` : BC}`}>
            <div className={C}><span className={`font-heading text-sm ${S}`}>{x.label}</span><span className={`px-1.5 ${F} ${x.isAlert ? MB : B}`}>{x.badge}</span></div>
            <div className={`truncate ${T} ${M}`}>{x.module}</div>
          </button>
        ))}
      </div>

      <div className={`${G} ${B} ${BG} gap-3 p-3 lg:grid-cols-[1fr_auto]`}>
        <div className={G}>
          <span className={M}>Deployment topology</span>
          <div className="grid gap-1 sm:grid-cols-3" role="group" aria-label="Deployment topologies">
            {d.topologies.map((t) => (
              <button key={t.id} type="button" aria-pressed={st.topology === t.id} onClick={() => set({ topology: t.id })} className={`${B} px-2 py-1 text-left ${F} ${st.topology === t.id ? `${BF} ${BC} ${S}` : `${BG} ${TM}`}`}>{t.label}</button>
            ))}
          </div>
        </div>
        <div className={G}>
          <span className={M}>Free plan usage</span>
          <div className="grid grid-cols-3 gap-1" role="group" aria-label="Free plan usage">
            {d.usagePresets.map((p) => (
              <button key={p} type="button" aria-pressed={st.usagePct === p} onClick={() => set({ usagePct: p })} className={`${B} px-2.5 py-1 ${T} ${F} ${st.usagePct === p ? `${BF} ${BC} ${S}` : `${BG} ${TM}`}`}>{p}%</button>
            ))}
          </div>
        </div>
      </div>

      <div className={`${G} sm:grid-cols-3`}>
        {[["status", r.statusLabel, stCls], ["module", r.modulePath, ""], ["d1_writes", `${r.d1Writes} (${r.d1Tables})`, r.d1Writes === 0 ? BV : ""]].map(([k, v, cls]) => (
          <div key={k} className={`${G} ${B} ${BG} p-2.5`}><span className={M}>{k}</span><span className={`truncate ${T} font-mono text-sm ${S} ${cls}`}>{v}</span></div>
        ))}
      </div>

      <div className={`${GM} gap-4 lg:grid-cols-3`}>
        {panel("Caller / Request", r.callerLabel, r.setupSnippet, T, `$ ${r.callerCommand}`)}
        {panel("Worker & D1 Contract", r.modulePath, r.contractLines, BV, `tables: ${r.d1Tables}`)}
        {panel("Response / Audit Artifact", r.artifactLabel, r.artifactBody, stCls)}
      </div>
    </section>
  );
}
