import { useState as U, type ReactNode as R } from "react";
import { simulateCampaignTrace as run, type CampaignLinksWorkbenchData as D } from "../domain/campaign-links-trace";

const B = "border border-border", BG = "bg-background", BH = "border-[var(--basalt-hair)]", BE = "bg-[var(--basalt-elevated)]", C = "grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2", G = "grid gap-2", G1 = "grid gap-1", F = "font-mono text-xs", M = `${F} text-muted-foreground`, T = "telemetry-num", GM = "grid min-w-0", MV = "text-[var(--band-moved)]", MB = `border border-[var(--band-moved)] ${MV}`, BV = "text-[var(--band-verified)]", S = "font-semibold", D = "Drop-off < 65%";
const rt = (r: number | null) => (r == null ? "n/a" : `${Math.round(r * 1e3) / 10}%`);

function panel(t: string, r: R, c: string, rc?: string, cmd?: string) {
  return <div key={t} className={`surface-basalt ${GM} content-start border ${BH} text-[var(--basalt-ink)]`}><div className={`${C} border-b ${BH} px-3 py-2 ${F} text-[var(--basalt-muted)]`}><span>{t}</span>{rc ? <span className={rc}>{r}</span> : r}</div>{cmd && <div className={`border-b ${BH} ${BE} px-3 py-2 ${F}`}><code>$ {cmd}</code></div>}<pre className={`cmd-scroll overflow-x-auto p-3 ${F} leading-6`}><code>{c}</code></pre></div>;
}

export function CampaignLinksWorkbench({ data: d }: { data: D }) {
  const [sel, setSel] = U(0);
  const e = d.entries[sel] ?? d.entries[0];
  const [q, setQ] = U<typeof e | null>(null);
  const [bot, setBot] = U(false);
  const [ok, setOk] = U(false);
  if (!e) return null;

  const inp = q ?? e;
  const tr = run({ ...inp, caller: bot ? "preview-bot" : "human" });
  const add = q && tr.valid ? tr.cliAddCommand : e.cliAddCommand;

  return (
    <section className={`${GM} gap-4 ${B} bg-card p-4`}>
      <div className={`${G} border-b border-border pb-3 sm:grid-cols-[1fr_auto]`}><h3 className={`font-heading text-base ${S}`}>Campaign link workbench</h3><span className={`${T} ${M}`}>{d.from} to {d.to} ({d.days}d)</span></div>
      <div className={`${G} sm:grid-cols-2 lg:grid-cols-4`} role="group" aria-label="Fixtures">
        {d.entries.map((x, i) => <button key={x.id} type="button" aria-pressed={i === sel} onClick={() => (setSel(i), setQ(null), setOk(false))} className={`${G} content-between ${B} p-3 text-left ${i === sel ? `border-foreground ${BG}` : "bg-card"}`}><div className={C}><span className={`font-heading text-sm ${S}`}>{x.linkKey || `${x.utmSource} / ${x.utmCampaign}`}</span><span className={`px-1.5 ${F} ${x.flaggedDropOff ? MB : B}`}>{x.flaggedDropOff ? D : x.status}</span></div><div className={`${C} ${T} ${M}`}><span className="truncate">{x.targetPath}</span><span>{rt(x.landingRate)}</span></div></button>)}
      </div>
      <div className={`${G} sm:grid-cols-4`}>
        {[["edge_clicks", e.edgeClicks], ["preview_bots", e.previewBots], ["beacon_visits", e.beaconVisits], ["landing_rate", rt(e.landingRate)]].map(([k, v], i) => {
          const w = i > 2 && e.flaggedDropOff;
          return <div key={k} className={`${G1} ${B} ${BG} p-2.5`}><div className={`${C} ${M}`}><span>{k}</span>{w && <span className={MV}>{D}</span>}</div><div className={`${T} font-mono text-lg ${S} ${w ? MV : ""}`}>{v}</div></div>;
        })}
      </div>
      <div className={`${G} ${B} ${BG} p-3 lg:grid-cols-[1fr_1fr_2fr_auto]`}>
        {(["channel", "slug", "targetPath"] as const).map((k) => <label key={k} className={G1}><span className={M}>{k === "targetPath" ? "target_path" : k}</span><input value={inp[k]} onChange={(v) => setQ({ ...inp, [k]: v.target.value })} className={`${B} ${BG} px-2 py-1 ${F} min-w-0 w-full`} /></label>)}
        <div className={G1}><span className={M}>caller</span><div className="grid grid-cols-2 gap-1" role="group" aria-label="Caller">{[false, true].map((b) => <button key={b ? 1 : 0} type="button" aria-pressed={bot === b} onClick={() => setBot(b)} className={`${B} px-2 py-1 ${bot === b ? `border-foreground bg-card ${S} ${F}` : `${BG} ${M}`}`}>{b ? "Twitterbot/1.0" : "Human browser"}</button>)}</div></div>
      </div>
      {tr.valid ? <div className={`${GM} gap-3 md:grid-cols-3`}>{panel("1. Request /go/...", `edge +${tr.edgeDelta} / bot +${tr.previewDelta}`, `GET ${tr.shortPath}\nUA: ${tr.callerHeader}`, T)}{panel("2. 302 Location", "302 Found", `Location: ${tr.location}\n${tr.headers.join("\n")}`, BV)}{panel("3. Scrubbed URL", "0 cookies", `replaceState -> ${tr.scrubbedPath}`, "text-[var(--band-human)]")}</div> : <div role="alert" className={`${MB} ${BG} p-3 ${F}`}>{tr.error}</div>}
      <div className={`${GM} gap-4 lg:grid-cols-2`}>
        {panel("kokumi link add", <button type="button" onClick={() => (navigator.clipboard?.writeText(add), setOk(true), setTimeout(setOk, 1500, false))} className={`border ${BH} ${BE} px-2 py-0.5 ${F}`}>{ok ? "Copied" : "Copy"}</button>, add)}
        {panel("kokumi campaigns --json", e.linkKey || e.utmCampaign, e.cliJson, `truncate ${BV}`, e.cliCampaignsCommand)}
      </div>
    </section>
  );
}
