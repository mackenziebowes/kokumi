import { useState } from "react";
import { lensReadout, reduceLens, type LensMode } from "../domain/hero-lens";
import { eventAttrs, type GoalEvent } from "../ports/events";
import { HeroLensToggle } from "./hero-lens-toggle";
import { MurmurationCanvas } from "./murmuration-canvas";

export interface BasaltHeroProps {
  title: string;
  frame: string;
  primaryHref: string;
  primaryLabel: string;
  primaryEvent: GoalEvent;
  demoHref: string;
  demoLabel: string;
  demoEvent: GoalEvent;
  heroCue: Record<string, string>;
  ctaCue: Record<string, string>;
}

export function BasaltHero(props: BasaltHeroProps) {
  const [mode, setMode] = useState<LensMode>("edge");
  const info = lensReadout(mode);

  return (
    <section
      className="surface-basalt flex min-h-[620px] items-center border-b-2 border-[var(--band-claimed-ink)] lg:min-h-[680px]"
      data-surface="basalt"
      aria-label="Edge Observatory"
    >
      <div className="material-grain-basalt" aria-hidden="true" />
      <MurmurationCanvas mode={mode} />

      <div className="basalt-scrim" aria-hidden="true" />

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-12 border-t border-[var(--basalt-hair)]"
        style={{
          background:
            "linear-gradient(to bottom, transparent, rgba(10,12,16,0.84) 40%, rgba(226,198,138,0.04) 42%, rgba(9,11,14,0.96) 100%)",
        }}
        aria-hidden="true"
      />

      <div
        className="pointer-events-none absolute top-6 z-10 hidden font-mono text-xs tracking-[0.12em] uppercase text-[var(--basalt-muted)] lg:block"
        style={{ left: "calc(var(--meridian-x) + 12px)" }}
      >
        {info.meridianLabel}
      </div>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 py-14 lg:py-20">
        <div className="max-w-[600px]" {...props.heroCue}>
          <h1 className="font-heading text-[clamp(2.25rem,4.3vw,3.75rem)] font-medium leading-[1.04] tracking-[-0.035em] text-[var(--basalt-ink)]">
            {props.title}
          </h1>

          <p className="mt-5 max-w-[48ch] text-base leading-relaxed text-[var(--basalt-ink)]/82 sm:text-[1.05rem]">
            {props.frame}
          </p>

          <HeroLensToggle
            mode={mode}
            onSelect={(next) => setMode((cur) => reduceLens(cur, { type: "select", mode: next }))}
          />

          <div className="mt-7 grid auto-cols-max grid-flow-col items-center gap-3" {...props.ctaCue}>
            <a
              data-slot="button"
              href={props.primaryHref}
              {...eventAttrs({ name: props.primaryEvent, label: props.primaryLabel })}
              className="inline-flex items-center bg-[var(--basalt-ink)] px-5 py-2.5 text-sm font-medium text-[var(--basalt)] transition-colors duration-75 hover:bg-white"
            >
              {props.primaryLabel}
            </a>
            <a
              data-slot="button"
              href={props.demoHref}
              {...eventAttrs({ name: props.demoEvent, label: props.demoLabel })}
              className="inline-flex items-center border border-[var(--basalt-hair)] px-4 py-2.5 text-sm font-medium text-[var(--basalt-ink)] transition-colors duration-75 hover:border-[var(--basalt-ink)]/45 hover:bg-white/5"
            >
              {props.demoLabel}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
