import { useEffect, useRef, useState } from "react";
import { AGENT_HANDOFF_PROMPT, reduceGuard, type GuardLoad, type SovereignQuota } from "../domain/sovereign-limits";
import { eventAttrs, type GoalEvent } from "../ports/events";
import { SovereignGuardPanel, type RequestStep } from "./sovereign-guard-panel";

export interface BasaltSovereignProps {
  title: string;
  body: string;
  steps: readonly RequestStep[];
  quota: SovereignQuota;
  primaryHref: string;
  primaryLabel: string;
  primaryEvent: GoalEvent;
  demoHref: string;
  demoLabel: string;
  demoEvent: GoalEvent;
  githubUrl: string;
  ossPath: string;
}

export function BasaltSovereign(p: BasaltSovereignProps) {
  const [load, setLoad] = useState<GuardLoad>("quiet");
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const g = new URLSearchParams(window.location.search).get("guard");
    if (g === "spike" || g === "shed") setLoad(g);
  }, []);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function onCopy() {
    try {
      if (!navigator?.clipboard?.writeText) return;
      await navigator.clipboard.writeText(AGENT_HANDOFF_PROMPT);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  const cta = "inline-grid place-items-center py-2.5 text-sm font-medium";

  return (
    <section
      id="sovereign"
      className="surface-basalt relative border-y-2 border-[var(--band-claimed-ink)] py-20 lg:py-24"
      data-surface="basalt"
      aria-label="Sovereign open source"
    >
      <div className="material-grain-basalt" aria-hidden />
      <div className="meridian-spine z-[2]" aria-hidden />
      <div className="meridian-ticks z-[2]" aria-hidden />

      <div className="relative z-10 mx-auto grid max-w-6xl items-start gap-12 px-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.18fr)]">
        <div className="min-w-0">
          <h2 className="font-heading text-[clamp(2rem,3.5vw,2.95rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[var(--basalt-ink)]">
            {p.title}
          </h2>
          <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-[var(--basalt-ink)]/82">{p.body}</p>

          <div className="mt-6 border border-[var(--basalt-hair)] bg-black/35">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-[var(--basalt-hair)] px-3.5 py-2">
              <span className="font-mono text-xs text-[var(--basalt-muted)]">Paste into Claude Code, Codex, or Cursor</span>
              <button
                type="button"
                onClick={onCopy}
                className="border border-[var(--basalt-hair)] bg-[var(--basalt-elevated)] px-3 py-1.5 text-sm font-medium text-[var(--basalt-ink)] hover:border-[var(--basalt-ink)]/45"
              >
                {copied ? "Copied" : "Copy agent prompt"}
              </button>
            </div>
            <pre className="m-0 overflow-x-auto p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-[var(--basalt-ink)]">{AGENT_HANDOFF_PROMPT}</pre>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-3 sm:auto-cols-max sm:grid-flow-col sm:items-center">
            <a data-slot="button" href={p.primaryHref} {...eventAttrs({ name: p.primaryEvent, label: p.primaryLabel })} className={`${cta} bg-[var(--basalt-ink)] px-5 text-[var(--basalt)] hover:bg-white`}>
              {p.primaryLabel}
            </a>
            <a data-slot="button" href={p.demoHref} {...eventAttrs({ name: p.demoEvent, label: p.demoLabel })} className={`${cta} border border-[var(--basalt-hair)] px-4 text-[var(--basalt-ink)] hover:border-[var(--basalt-ink)]/45 hover:bg-white/5`}>
              {p.demoLabel}
            </a>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[var(--basalt-hair)] pt-5 text-sm font-medium sm:auto-cols-max sm:grid-flow-col">
            <a href={p.githubUrl}>GitHub</a>
            <a href={p.ossPath}>Open source</a>
            <a href="/docs/self-hosting">Self-hosting</a>
            <a href="/docs/cli">CLI docs</a>
          </div>
        </div>

        <SovereignGuardPanel
          steps={p.steps}
          quota={p.quota}
          load={load}
          onSelect={(next) => setLoad((cur) => reduceGuard(cur, { type: "select", load: next }))}
        />
      </div>
    </section>
  );
}
