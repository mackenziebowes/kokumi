import { lazy, Suspense, useEffect, useReducer, useState } from "react";
import { isMobileBrowser } from "../domain/mobile-ua";
import { currentBeat, parseThreadParam, reducePhase1, STEERING_CHIPS } from "../domain/phase1-explainer";

const Murmuration = lazy(() => import("./murmuration-canvas").then((m) => ({ default: m.MurmurationCanvas })));

export interface BasaltHeroProps { title: string; frame: string; heroCue: Record<string, string>; }

const btn = "inline-grid place-items-center py-2.5 text-sm font-medium transition-colors";
const fade = "linear-gradient(to bottom,transparent,rgba(10,12,16,0.84) 40%,rgba(226,198,138,0.04) 42%,rgba(9,11,14,0.96) 100%)";
const bar = (i: number, b: number) => (i === b ? "bg-[var(--band-verified)]" : i < b ? "bg-[var(--basalt-ink)]/55" : "bg-[var(--basalt-hair)]");
const chip = (on: boolean) =>
  on
    ? "border-[var(--band-verified)] bg-[var(--basalt-elevated)] text-[var(--basalt-ink)]"
    : "border-[var(--basalt-hair)] bg-[var(--basalt-deep)]/70 text-[var(--basalt-muted)] hover:border-[var(--basalt-ink)]/35 hover:text-[var(--basalt-ink)]";

export function BasaltHero({ title, frame, heroCue }: BasaltHeroProps) {
  const [st, send] = useReducer(reducePhase1, { thread: "overview", beat: 0 });
  const [desktopReady, setDesktopReady] = useState(false);

  useEffect(() => {
    const t = parseThreadParam(new URLSearchParams(window.location.search).get("thread"));
    if (t !== "overview") send({ type: "steer", thread: t });
    if (!isMobileBrowser()) setDesktopReady(true);
  }, []);

  const beat = currentBeat(st);
  const raw = st.thread === "overview" && st.beat === 0;

  function onKey(e: React.KeyboardEvent) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    send({ type: e.key === "ArrowRight" ? "next" : "prev" });
  }

  function onNext() {
    if (st.beat < 2) return send({ type: "next" });
    const u = new URL(window.location.href);
    if (st.thread === "overview") u.searchParams.delete("thread");
    else u.searchParams.set("thread", st.thread);
    u.hash = "wayfinding";
    window.history.replaceState(null, "", u.toString());
    window.dispatchEvent(new CustomEvent("kokumi:wayfinding", { detail: { thread: st.thread } }));
    document.getElementById("wayfinding")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section
      className="surface-basalt grid min-h-[620px] items-center border-b-2 border-[var(--band-claimed-ink)] lg:min-h-[680px]"
      data-surface="basalt" aria-label="Edge Observatory" onKeyDown={onKey}
    >
      <div className="material-grain-basalt" aria-hidden="true" />
      {desktopReady ? <Suspense fallback={null}><Murmuration choreography={beat.choreography} /></Suspense> : null}
      <div className="basalt-scrim" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 border-t border-[var(--basalt-hair)]" style={{ background: fade }} aria-hidden="true" />
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-14 lg:py-20">
        <div className="grid max-w-[600px] gap-7" {...heroCue}>
          <div className="grid grid-rows-[auto_minmax(11.5rem,auto)_auto] gap-5">
            <div className="grid max-w-[168px] grid-cols-3 gap-2" aria-hidden="true">
              {[0, 1, 2].map((i) => <span key={i} className={`h-[2px] transition-colors ${bar(i, st.beat)}`} />)}
            </div>
            <div className="grid content-start gap-4" aria-live="polite">
              <h1 className="font-heading text-[clamp(2.15rem,4.1vw,3.5rem)] font-medium leading-[1.05] tracking-[-0.035em] text-[var(--basalt-ink)]">{raw ? title : beat.headline}</h1>
              <p className="max-w-[48ch] text-base leading-relaxed text-[var(--basalt-ink)]/82 sm:text-lg">{raw ? frame : beat.body}</p>
            </div>
            <div className="grid grid-flow-col auto-cols-max items-center gap-3">
              <button type="button" data-slot="button" onClick={onNext} className={`${btn} bg-[var(--basalt-ink)] px-5 text-[var(--basalt)] hover:bg-white`}>{beat.nextLabel}</button>
              {st.beat > 0 ? <button type="button" data-slot="button" onClick={() => send({ type: "prev" })} className={`${btn} border border-[var(--basalt-hair)] px-4 text-[var(--basalt-ink)] hover:border-[var(--basalt-ink)]/45 hover:bg-white/5`}>Back</button> : null}
            </div>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2" role="group" aria-label="Explore by question">
            {STEERING_CHIPS.map(({ thread, question }) => (
              <button key={thread} type="button" aria-pressed={st.thread === thread} onClick={() => send({ type: "steer", thread })} className={`grid items-center border px-3.5 py-2.5 text-left text-sm text-pretty transition-colors ${chip(st.thread === thread)}`}>{question}</button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
