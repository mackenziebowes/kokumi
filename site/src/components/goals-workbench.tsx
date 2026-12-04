import { useState as U, type ReactNode as R } from "react";
import { compileGoalContract as run, type GoalsWorkbenchData as D, type IdempotencyMode as IM } from "../domain/goals-workbench";

const B = "border border-border", BG = "bg-background", BC = "bg-card", BH = "border-[var(--basalt-hair)]", BE = "bg-[var(--basalt-elevated)]", BF = "border-foreground", CS = "cmd-scroll overflow-x-auto", C = "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2", G = "grid gap-2", F = "font-mono text-xs", M = `${F} text-muted-foreground`, T = "telemetry-num", GM = "grid min-w-0", MV = "text-[var(--band-moved)]", MB = `border border-[var(--band-moved)] ${MV}`, BV = "text-[var(--band-verified)]", S = "font-semibold", I = `${B} ${BG} w-full min-w-0 px-2 py-1 ${F}`, BX = `${G} ${B} ${BG} p-3`;
const OPTS = { kind: ["page_reached", "component_submitted", "tool_used"], capture: ["server_header", "beacon_path", "client_event", "tool_call"] } as const;

function panel(t: string, rt: R, c: string, rc?: string, cmd?: string) {
  return <div key={t} className={`surface-basalt ${GM} content-start border ${BH} text-[var(--basalt-ink)]`}><div className={`${C} border-b ${BH} px-3 py-2 ${F} text-[var(--basalt-muted)]`}><span>{t}</span><span className={rc}>{rt}</span></div>{cmd && <div className={`${CS} border-b ${BH} ${BE} px-3 py-2 ${F}`}><code>$ {cmd}</code></div>}<pre className={`${CS} whitespace-pre-wrap p-3 ${F}`}><code>{c}</code></pre></div>;
}

export function GoalsWorkbench({ data: d }: { data: D }) {
  const p0 = d.presets[0]!;
  const [s, ss] = U({ ...p0, idempotency: "fresh" as IM });
  const [ok, setOk] = U(false);
  const r = run(s);
  const pick = (x: Pick<typeof p0, "name" | "kind" | "target" | "capture">) => (ss({ ...s, ...x }), setOk(false));

  return (
    <section className={`${GM} gap-4 ${B} ${BC} p-4`}>
      <div className={`${G} border-b border-border pb-3 sm:grid-cols-[1fr_auto]`}><h3 className={`font-heading text-base ${S}`}>Goals workbench</h3><span className={`${T} ${M}`}>POST /api/v1/goals</span></div>
      <div className={`${G} sm:grid-cols-2 lg:grid-cols-4`} role="group" aria-label="Goal presets">
        {d.presets.map((p) => { const a = s.name === p.name && s.kind === p.kind && s.target === p.target && s.capture === p.capture; return <button key={p.id} type="button" aria-pressed={a} onClick={() => pick(p)} className={`${G} content-between ${B} p-3 text-left ${a ? `${BF} ${BG}` : BC}`}><div className={C}><span className={`font-heading text-sm ${S}`}>{p.label}</span><span className={`px-1.5 ${F} ${p.isTrap ? MB : B}`}>{p.badge}</span></div><div className={`${C} ${T} ${M}`}><span className="truncate">{p.target}</span>{p.capture}</div></button>; })}
      </div>
      <div className={`${BX} lg:grid-cols-4`}>
        {(["name", "kind", "target", "capture"] as const).map((k) => <label key={k} className={G}><span className={M}>{k}</span>{k === "kind" || k === "capture" ? <select value={s[k]} onChange={(e) => ss({ ...s, [k]: e.target.value })} className={I}>{OPTS[k].map((o) => <option key={o} value={o}>{o}</option>)}</select> : <input value={s[k]} onChange={(e) => ss({ ...s, [k]: e.target.value })} className={I} />}</label>)}
      </div>
      <div className={`${BX} items-center sm:grid-cols-[auto_1fr]`}><span className={M}>Idempotency-Key</span><div className={`${G} grid-cols-3`} role="group" aria-label="Idempotency mode">{(["fresh", "replay", "conflict"] as const).map((m) => <button key={m} type="button" aria-pressed={s.idempotency === m} onClick={() => ss({ ...s, idempotency: m })} className={`${B} px-2 py-1 ${s.idempotency === m ? `${BF} ${BC} ${S} ${F}` : `${BG} ${M}`}`}>{m}</button>)}</div></div>
      {r.valid ? (
        <><div className={`${GM} gap-3 md:grid-cols-3`}>{panel(r.step1Title, r.capture, r.step1Body, BV)}{panel(r.step2Title, r.idempotency, r.step2Body, T)}{panel(r.step3Title, r.d1Table, r.step3Body, "text-[var(--band-human)]")}</div><div className={`${GM} gap-4 lg:grid-cols-2`}><div className={`${GM} content-start gap-4`}>{panel("kokumi goal add", <button type="button" onClick={() => (navigator.clipboard?.writeText(r.cliAddCommand), setOk(true), setTimeout(setOk, 1500, false))} className={`border ${BH} ${BE} px-2 py-0.5 ${F}`}>{ok ? "Copied" : "Copy"}</button>, r.cliAddCommand)}{panel("POST /api/v1/goals", [r.writeStatus, ...r.writeHeaders].join(" "), r.writeResponseJson, `${T} ${r.writeStatus === 409 ? MV : BV}`, r.curlCommand)}</div>{panel("GET /api/v1/goals", r.readEndpoint, d.registryJson, `truncate ${BV}`)}</div></>
      ) : (
        <div role="alert" className={`${G} ${MB} ${BG} p-3 ${F}`}><div className={S}>{r.error}</div>{r.trapReason && <p className={M}>{r.trapReason}</p>}{r.fixes.length > 0 && <div className={`${G} sm:grid-cols-3`}>{r.fixes.map((x) => <button key={x.label} type="button" onClick={() => pick(x)} className={`${B} ${BC} px-2.5 py-2 text-left ${F} ${S} text-foreground`}>{x.label}</button>)}</div>}</div>
      )}
    </section>
  );
}
