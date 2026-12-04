import { useState as U, type ReactNode as R } from "react";
import { simulateImportWorkbench as run, type ImportPresetId as PI, type ImportSource as IS, type ImportWorkbenchData as W } from "../domain/import-workbench";

type S = { presetId: PI | "custom"; source: IS; raw: string; dryRun: boolean; copied: "cli" | "agent" | null };
const BG = "bg-background", B = `border ${BG}`, H = "border-[var(--basalt-hair)]", E = "bg-[var(--basalt-elevated)]", HB = `border-b ${H} px-3 py-2`, CS = "cmd-scroll overflow-x-auto", C = "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2", G = "grid gap-2", G2 = "grid grid-cols-2 gap-1", M = "grid min-w-0", D = "text-muted-foreground", N = "telemetry-num", Q = "font-semibold", MV = "text-[var(--band-moved)]", G5 = "grid grid-cols-5 p-1.5", CL = ["day", "path", "ref_tag", "referrer_host", "n"] as const;
const pn = (t: string, rt: R, b: string, cmd?: string) => <div className={`surface-basalt ${M} content-start border ${H} text-[var(--basalt-ink)]`}><div className={`${C} ${HB} text-[var(--basalt-muted)]`}>{t}{rt}</div>{cmd && <div className={`${CS} ${HB} ${E}`}><code>$ {cmd}</code></div>}<pre className={`${CS} p-3`}><code>{b}</code></pre></div>;

export function ImportWorkbench({ data: d }: { data: W }) {
  const df = d.defaults, ps = d.presets;
  const [st, ss] = U<S>({ presetId: ps.find((p) => p.raw === df.raw)?.id ?? "custom", source: df.source, raw: df.raw, dryRun: df.dryRun, copied: null });
  const set = (p: Partial<S>) => ss((v) => ({ ...v, copied: null, ...p }));
  const r = run({ ...st, idemKey: df.idemKey });
  const tn = r.ok ? "text-[var(--band-verified)]" : MV;
  const cp = (k: "cli" | "agent", x: string) => (navigator.clipboard?.writeText(x), set({ copied: k }), setTimeout(set, 1500, {}));
  const tg = (l: string, xs: [string, boolean, Partial<S>][]) => <div className={G}><span className={D}>{l}</span><div className={G2} role="group" aria-label={l}>{xs.map(([k, a, p]) => <button key={k} type="button" aria-pressed={a} onClick={() => set(p)} className={`border p-1 ${a ? `border-foreground bg-card ${Q}` : D}`}>{k}</button>)}</div></div>;

  return <section className={`${M} gap-4 border bg-card p-4 font-mono text-xs`}>
<div className={`${C} border-b pb-3`}><h3 className={`font-heading text-base ${Q}`}>Import simulator</h3><span className={`${N} ${D}`}>POST /api/v1/import</span></div>
<div className={`${G} sm:grid-cols-2 lg:grid-cols-4`} role="group" aria-label="Import scenarios">{ps.map(({ id, label, badge, source, isError, raw }) => { const a = st.presetId === id; return <button key={id} type="button" aria-pressed={a} onClick={() => set({ presetId: id, source, raw })} className={`${G} ${a ? `border-foreground ${B}` : "border"} p-2 text-left`}><div className={C}><span className={`font-heading text-sm ${Q}`}>{label}</span><span className={`border px-1 ${isError ? MV : ""}`}>{badge}</span></div><div className={`${N} ${D}`}>{source} · {isError ? "error" : "ready"}</div></button>; })}</div>
<div className={`${G} ${B} gap-3 p-3 sm:grid-cols-2`}>{tg("Export source", (["umami", "plausible"] as const).map((s) => [s, st.source === s, { presetId: "custom", source: s }]))}{tg("Execution mode", [["--dry-run", st.dryRun, { dryRun: true }], ["live write", !st.dryRun, { dryRun: false }]])}</div>
<label className={G}><div className={`${C} ${D}`}><span>Export sample input</span><span className={N}>{r.detectedColumns[0] ? r.detectedColumns.join(", ") : "zero data leaves browser"}</span></div><textarea aria-label="Export sample input" rows={5} value={st.raw} onChange={(e) => set({ presetId: "custom", raw: e.target.value })} className={`${B} p-2`} /></label>
<div className={`${G} sm:grid-cols-4`}>{[["status", r.statusBadge, tn], ["cli exit", `${r.exitCode} ${r.exitName}`, tn], ["rows / batches", `${r.totalRows}/${r.batchCount}`], ["batch key", r.firstBatchKey || "none"]].map(([k, v, c]) => <div key={k} className={`${G} ${B} p-2`}><span className={D}>{k}</span><span className={`truncate ${N} ${Q} ${c || ""}`}>{v}</span></div>)}</div>
{r.errorHint ? <div role="alert" className={`${B} border-current p-3 ${Q} ${MV}`}>{r.errorHint}</div> : r.previewRows[0] && <div className={`${CS} ${B}`}><div className={`${G5} border-b ${D}`}>{CL.map((c) => <span key={c}>{c}</span>)}</div>{r.previewRows.map((w, i) => <div key={i} className={`${G5} border-t ${N}`}>{CL.map((c) => <span key={c} className="truncate">{w[c] === "" ? "-" : w[c]}</span>)}</div>)}</div>}
<div className={`${M} gap-4 lg:grid-cols-2`}>{pn("POST /api/v1/import", <span className={`${N} ${tn}`}>{r.statusBadge}</span>, r.workerPayloadJson)}{pn("CLI kokumi import", <div className={G2}>{([["cli", "Copy CLI", r.cliCommand], ["agent", "Copy agent prompt", r.agentPrompt]] as const).map(([k, l, x]) => <button key={k} type="button" onClick={() => cp(k, x)} className={`border ${H} ${E} px-2`}>{st.copied === k ? "Copied" : l}</button>)}</div>, r.cliEnvelopeJson, r.cliCommand)}</div>
  </section>;
}
