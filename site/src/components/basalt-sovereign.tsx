import { useEffect, useState } from "react";
import { reduceGuard, type GuardLoad, type SovereignQuota } from "../domain/sovereign-limits";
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

export function BasaltSovereign(props: BasaltSovereignProps) {
  const [load, setLoad] = useState<GuardLoad>("quiet");

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("guard");
    if (param === "spike" || param === "shed") setLoad(param);
  }, []);

  return (
    <section
      id="sovereign"
      className="surface-basalt relative border-y-2 border-[var(--band-claimed-ink)] py-20 lg:py-24"
      data-surface="basalt"
      aria-label="Sovereign open source"
    >
      <div className="material-grain-basalt" aria-hidden="true" />
      <div className="meridian-spine z-[2]" aria-hidden="true" />
      <div className="meridian-ticks z-[2]" aria-hidden="true" />

      <div className="relative z-10 mx-auto grid max-w-6xl items-start gap-12 px-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.18fr)]">
        <div className="min-w-0">
          <h2 className="font-heading text-[clamp(2rem,3.5vw,2.95rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[var(--basalt-ink)]">
            {props.title}
          </h2>
          <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-[var(--basalt-ink)]/82">{props.body}</p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              data-slot="button"
              href={props.primaryHref}
              {...eventAttrs({ name: props.primaryEvent, label: props.primaryLabel })}
              className="inline-flex items-center rounded bg-[var(--basalt-ink)] px-5 py-2.5 text-sm font-medium text-[var(--basalt)] hover:bg-white"
            >
              {props.primaryLabel}
            </a>
            <a
              data-slot="button"
              href={props.demoHref}
              {...eventAttrs({ name: props.demoEvent, label: props.demoLabel })}
              className="inline-flex items-center rounded border border-[var(--basalt-hair)] px-4 py-2.5 text-sm font-medium text-[var(--basalt-ink)] hover:border-[var(--basalt-ink)]/45 hover:bg-white/5"
            >
              {props.demoLabel}
            </a>
          </div>

          <div className="mt-7 flex flex-wrap gap-x-4 gap-y-2 border-t border-[var(--basalt-hair)] pt-5 text-sm font-medium">
            <a href={props.githubUrl}>GitHub</a>
            <a href={props.ossPath}>Open source</a>
            <a href="/docs/self-hosting">Self-hosting</a>
            <a href="/docs/cli">CLI docs</a>
          </div>
        </div>

        <SovereignGuardPanel
          steps={props.steps}
          quota={props.quota}
          load={load}
          onSelect={(next) => setLoad((cur) => reduceGuard(cur, { type: "select", load: next }))}
        />
      </div>
    </section>
  );
}
