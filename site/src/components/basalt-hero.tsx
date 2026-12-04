import { useEffect, useReducer } from "react";
import { currentBeat, parseThreadParam, reducePhase1, STEERING_CHIPS } from "../domain/phase1-explainer";
import { MurmurationCanvas } from "./murmuration-canvas";

export interface BasaltHeroProps {
  title: string;
  frame: string;
  heroCue: Record<string, string>;
}

const btn = "inline-grid place-items-center py-2.5 text-sm font-medium transition-colors";
const fade = "linear-gradient(to bottom,transparent,rgba(10,12,16,0.84) 40%,rgba(226,198,138,0.04) 42%,rgba(9,11,14,0.96) 100%)";
const barTone = (s: number, b: number) => (s === b ? "bg-[var(--band-verified)]" : s < b ? "bg-[var(--basalt-ink)]/55" : "bg-[var(--basalt-hair)]");
const chipTone = (on: boolean) =>
  on
    ? "border-[var(--band-verified)] bg-[var(--basalt-elevated)] text-[var(--basalt-ink)]"
    : "border-[var(--basalt-hair)] bg-[var(--basalt-deep)]/70 text-[var(--basalt-muted)] hover:border-[var(--basalt-ink)]/35 hover:text-[var(--basalt-ink)]";

export function BasaltHero(props: BasaltHeroProps) {
  const [state, dispatch] = useReducer(reducePhase1, { thread: "overview", beat: 0 });

  useEffect(() => {
    const t = parseThreadParam(new URLSearchParams(window.location.search).get("thread"));
    if (t !== "overview") dispatch({ type: "steer", thread: t });
  }, []);

  const beat = currentBeat(state);
  const raw = state.thread === "overview" && state.beat === 0;
  const headline = raw ? props.title : beat.headline;
  const body = raw ? props.frame : beat.body;

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    dispatch({ type: e.key === "ArrowRight" ? "next" : "prev" });
  }

  function handlePrimary() {
    if (state.beat < 2) return dispatch({ type: "next" });
    const url = new URL(window.location.href);
    if (state.thread === "overview") url.searchParams.delete("thread");
    else url.searchParams.set("thread", state.thread);
    url.hash = "wayfinding";
    window.history.replaceState(null, "", url.toString());
    window.dispatchEvent(new CustomEvent("kokumi:wayfinding", { detail: { thread: state.thread } }));
    document.getElementById("wayfinding")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section
      className="surface-basalt grid min-h-[620px] items-center border-b-2 border-[var(--band-claimed-ink)] lg:min-h-[680px]"
      data-surface="basalt" aria-label="Edge Observatory" onKeyDown={onKeyDown}
    >
      <div className="material-grain-basalt" aria-hidden="true" />
      <MurmurationCanvas choreography={beat.choreography} />
      <div className="basalt-scrim" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 border-t border-[var(--basalt-hair)]" style={{ background: fade }} aria-hidden="true" />
      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-14 lg:py-20">
        <div className="grid max-w-[600px] gap-7" {...props.heroCue}>
          <div className="grid grid-rows-[auto_minmax(11.5rem,auto)_auto] gap-5">
            <div className="grid max-w-[168px] grid-cols-3 gap-2" aria-hidden="true">
              {[0, 1, 2].map((s) => <span key={s} className={`h-[2px] transition-colors ${barTone(s, state.beat)}`} />)}
            </div>
            <div className="grid content-start gap-4" aria-live="polite">
              <h1 className="font-heading text-[clamp(2.15rem,4.1vw,3.5rem)] font-medium leading-[1.05] tracking-[-0.035em] text-[var(--basalt-ink)]">{headline}</h1>
              <p className="max-w-[48ch] text-base leading-relaxed text-[var(--basalt-ink)]/82 sm:text-lg">{body}</p>
            </div>
            <div className="grid grid-flow-col auto-cols-max items-center gap-3">
              <button type="button" data-slot="button" onClick={handlePrimary} className={`${btn} bg-[var(--basalt-ink)] px-5 text-[var(--basalt)] hover:bg-white`}>{beat.nextLabel}</button>
              {state.beat > 0 ? (
                <button type="button" data-slot="button" onClick={() => dispatch({ type: "prev" })} className={`${btn} border border-[var(--basalt-hair)] px-4 text-[var(--basalt-ink)] hover:border-[var(--basalt-ink)]/45 hover:bg-white/5`}>Back</button>
              ) : null}
            </div>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2" role="group" aria-label="Explore by question">
            {STEERING_CHIPS.map(({ thread, question }) => (
              <button key={thread} type="button" aria-pressed={state.thread === thread} onClick={() => dispatch({ type: "steer", thread })} className={`grid items-center border px-3.5 py-2.5 text-left text-sm text-pretty transition-colors ${chipTone(state.thread === thread)}`}>
                {question}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
