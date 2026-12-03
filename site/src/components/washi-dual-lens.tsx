import { useEffect, useState } from "react";
import { reduceDualLens, type DualLensData, type DualLensTab } from "../domain/dual-lens";
import { eventAttrs, type GoalEvent } from "../ports/events";
import { DualLensPanels } from "./dual-lens-panels";
import { WashiLegend } from "./washi-backdrop";
import { WashiPlateSurface } from "./washi-plate-surface";

export interface WashiDualLensProps {
  title: string;
  body: string;
  points?: readonly string[];
  data: DualLensData;
  dashboardHref: string;
  demoHref: string;
  demoLabel: string;
  demoEvent: GoalEvent;
  proofCue: Record<string, string>;
}

export function WashiDualLens(props: WashiDualLensProps) {
  const [tab, setTab] = useState<DualLensTab>("human");

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("lens") === "agent") {
      setTab("agent");
    }
  }, []);

  function onTabKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      setTab((cur) => reduceDualLens(cur, { type: "toggle" }));
    }
  }

  return (
    <section
      id="dual-lens"
      className="surface-washi relative overflow-hidden border-b border-[var(--washi-hair)] py-20 lg:py-24"
      data-surface="washi"
      aria-label="Dual-lens telemetry"
    >
      <div className="material-grain-washi" aria-hidden="true" />
      <WashiPlateSurface scene="dual-lens" attendKey={tab} />

      <div
        className="relative z-10 mx-auto grid max-w-6xl items-start gap-12 px-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]"
        {...props.proofCue}
      >
        <div data-keep-clear>
          <h2 className="font-heading text-[clamp(2rem,3.4vw,2.9rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[var(--sumi)]">
            {props.title}
          </h2>
          <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-[var(--sumi-muted)]">{props.body}</p>
          {props.points?.length ? (
            <ul className="mt-5 grid gap-2.5 border-t border-[var(--washi-hair)] pt-4 text-sm leading-relaxed text-[var(--sumi)]">
              {props.points.map((point) => (
                <li key={point} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2.5">
                  <span className="mt-2 h-[2px] w-3 bg-[var(--band-verified)]" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <WashiLegend />
          <div className="mt-6 grid auto-cols-max grid-flow-col gap-5 text-sm font-medium">
            <a href={props.demoHref} {...eventAttrs({ name: props.demoEvent, label: props.demoLabel })}>
              {props.demoLabel}
            </a>
            <a href={props.dashboardHref}>Dashboard architecture</a>
          </div>
        </div>

        <div className="overflow-hidden border border-[var(--washi-hair)] bg-[var(--washi-card)]" data-keep-clear>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--washi-hair)] bg-[var(--washi)]/75 px-4 py-3">
            <div
              className="inline-flex border border-[var(--washi-hair)] bg-black/5 p-0.5"
              role="tablist"
              aria-label="Telemetry lens"
              onKeyDown={onTabKeyDown}
            >
              {(["human", "agent"] as const).map((choice) => {
                const active = tab === choice;
                return (
                  <button
                    key={choice}
                    id={`dual-tab-${choice}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab((cur) => reduceDualLens(cur, { type: "select", tab: choice }))}
                    className={`px-3 py-1.5 font-mono text-xs ${
                      active ? "bg-[var(--sumi)] font-medium text-[var(--washi)]" : "text-[var(--sumi-muted)] hover:text-[var(--sumi)]"
                    }`}
                  >
                    {choice === "human" ? "Human View" : "Agent CLI"}
                  </button>
                );
              })}
            </div>
            <span className="font-mono text-xs text-[var(--sumi-muted)]">Synchronized /api/v1 fixture</span>
          </div>

          <DualLensPanels data={props.data} tab={tab} />
        </div>
      </div>
    </section>
  );
}
