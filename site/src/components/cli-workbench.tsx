import { useState as U, type ReactNode as R } from "react";
import { compileCliSimulation as run, type CliWorkbenchData as D } from "../domain/cli-workbench";

const B = "border border-border", BG = "bg-background", BC = "bg-card", BH = "border-[var(--basalt-hair)]", BE = "bg-[var(--basalt-elevated)]", BF = "border-foreground", CS = "cmd-scroll overflow-x-auto", C = "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2", G = "grid gap-2", GL = `${G} sm:grid-cols-2 lg:grid-cols-4`, BX = `${G} ${B} ${BG}`, F = "font-mono text-xs", TM = "text-muted-foreground", M = `${F} ${TM}`, T = "telemetry-num", GM = "grid min-w-0", MV = "text-[var(--band-moved)]", MB = `border border-[var(--band-moved)] ${MV}`, BV = "text-[var(--band-verified)]", S = "font-semibold", BI = "text-[var(--basalt-ink)]", BM = "text-[var(--basalt-muted)]";

function panel(t: string, rt: R, c: string, rc?: string, cmd?: string) {
  return <div key={t} className={`surface-basalt ${GM} content-start border ${BH} ${BI}`}><div className={`${C} border-b ${BH} px-3 py-2 ${F} ${BM}`}><span>{t}</span>{rc ? <span className={rc}>{rt}</span> : rt}</div>{cmd && <div className={`${CS} border-b ${BH} ${BE} px-3 py-2 ${F}`}><code>$ {cmd}</code></div>}<pre className={`${CS} whitespace-pre-wrap p-3 ${F} leading-6`}><code>{c}</code></pre></div>;
}

function btn(k: string, a: boolean, fn: () => void, x = "") {
  return <button key={k} type="button" aria-pressed={a} onClick={fn} className={`${B} px-2 py-1 ${F} ${a ? `${BF} ${BC} ${S}` : `${BG} ${TM}`} ${x}`}>{k}</button>;
}

export function CliWorkbench({ data: d }: { data: D }) {
  const [st, ss] = U(d.defaults), [ok, setOk] = U(false);
  const { scenario: sc, rawReferrer: rr, budget: bg, skillFormat: sf } = st;
  const r = run(st), ex = `${r.exitCode} ${r.exitName}`, et = r.isError || r.exitCode ? MV : BV, qt = r.untrustedInjected ? MV : BV, qL = r.untrustedInjected ? "untrusted" : "known host";
  const set = (p: Partial<typeof st>) => (ss({ ...st, ...p }), setOk(false));
  const sum = `exit: ${ex}\ntokens: ~${r.tokenCount}\nomitted: ${r.omittedCount}\nquarantine: ${qL}\nreferrer: ${JSON.stringify(r.sanitizedReferrer)}`;
  const sk = <div className="grid grid-flow-col gap-1" role="group" aria-label="Skill format">{(["skill", "onboarding-skill"] as const).map((f) => <button key={f} type="button" aria-pressed={sf === f} onClick={() => ss({ ...st, skillFormat: f })} className={`border ${BH} px-2 py-0.5 ${F} ${sf === f ? `${BE} ${BI} ${S}` : BM}`}>{f}</button>)}</div>;

  return (
    <section className={`${GM} gap-4 ${B} ${BC} p-4`}>
      <div className={`${G} border-b border-border pb-3 sm:grid-cols-[1fr_auto]`}><h3 className={`font-heading text-base ${S}`}>CLI safety workbench</h3><span className={`${T} ${M}`}>schema_version: 1</span></div>
      <div className={GL} role="group" aria-label="CLI scenarios">{d.scenarios.map((x) => <button key={x.id} type="button" aria-pressed={sc === x.id} onClick={() => set({ scenario: x.id })} className={`${G} content-between ${B} p-3 text-left ${sc === x.id ? `${BF} ${BG}` : BC}`}><div className={C}><span className={`font-heading text-sm ${S}`}>{x.label}</span><span className={`px-1.5 ${F} ${x.isAlert ? MB : B}`}>{x.badge}</span></div><div className={`truncate ${T} ${M}`}>{x.command}</div></button>)}</div>
      {sc === "moved" && <div className={`${BX} p-3`}><span className={M}>Visitor referrer preset</span><div className={GL} role="group" aria-label="Referrer presets">{d.referrerPresets.map((p) => btn(p.label, rr === p.value, () => set({ rawReferrer: p.value }), "text-left"))}</div><label className={G}><span className={M}>Raw visitor referrer</span><input aria-label="Raw visitor referrer" value={rr} onChange={(e) => set({ rawReferrer: e.target.value })} className={`${B} ${BG} w-full min-w-0 px-2 py-1 ${F}`} /></label><div className={`${G} items-center sm:grid-cols-[auto_1fr]`}><span className={M}>--budget</span><div className="grid grid-cols-4 gap-2" role="group" aria-label="Token budget">{d.budgetOptions.map((b) => btn(b, bg === b, () => set({ budget: b })))}</div></div></div>}
      <div className={`${G} sm:grid-cols-4`}>{[["exit", ex, et], ["tokens", `~${r.tokenCount}`, ""], ["omitted", `${r.omittedCount}`, r.omittedCount ? MV : ""], ["quarantine", qL, qt]].map(([k, v, t]) => <div key={k} className={`${BX} p-2.5`}><span className={M}>{k}</span><span className={`${T} font-mono text-base ${S} ${t}`}>{v}</span></div>)}</div>
      <div className={`${GM} gap-4 lg:grid-cols-2`}><div className={`${GM} content-start gap-4`}>{panel("Command & Exit", `exit ${ex}`, sum, `${T} ${et}`, r.commandLine)}{panel("Dual Skill Contract", sk, r.skillPreview, undefined, r.skillCommand)}</div>{panel("Stdout JSON envelope", <button type="button" onClick={() => (navigator.clipboard?.writeText(r.envelopeJson), setOk(true), setTimeout(setOk, 1500, false))} className={`border ${BH} ${BE} px-2 py-0.5 ${F}`}>{ok ? "Copied" : "Copy"}</button>, r.envelopeJson)}</div>
    </section>
  );
}
