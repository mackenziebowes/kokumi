import { lazy, Suspense, useEffect, useState } from "react";
import { reduceDualLens, type DualLensData, type DualLensTab } from "../domain/dual-lens";
import { isMobileBrowser } from "../domain/mobile-ua";
import { goalSpec, INITIAL_FIT_STATE, reduceFit, type FitGoal } from "../domain/phase2-fit";
import type { GoalEvent } from "../ports/events";
import { DualLensPanels } from "./dual-lens-panels";
import { FitArtifactCard } from "./fit-artifact-card";
import { FitGoalPicker } from "./fit-goal-picker";

const LazyWashiPlateSurface = lazy(() =>
  import("./washi-plate-surface").then((m) => ({ default: m.WashiPlateSurface })),
);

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

const washiCls = "pointer-events-none absolute inset-0 z-[1] block h-full w-full";
const tabClass = (on: boolean) =>
  `px-3 py-1.5 font-mono text-sm ${on ? "bg-sumi font-medium text-washi" : "text-sumi-muted hover:text-sumi"}`;

export function WashiDualLens({ title, body, data, proofCue }: WashiDualLensProps) {
  const [fit, setFit] = useState(INITIAL_FIT_STATE);
  const [tab, setTab] = useState<DualLensTab>("human");
  const [desktopReady, setDesktopReady] = useState(false);
  const [mobileSkipped, setMobileSkipped] = useState(false);

  useEffect(() => {
    if (isMobileBrowser()) setMobileSkipped(true);
    else setDesktopReady(true);

    const applyThread = (thread?: string | null) => {
      if (!thread) return;
      const next = reduceFit(INITIAL_FIT_STATE, { type: "from_thread", thread });
      setFit(next);
      setTab(goalSpec(next.goal).defaultLens);
    };
    const params = new URLSearchParams(window.location.search);
    applyThread(params.get("thread"));
    if (params.get("lens") === "agent") setTab("agent");

    const onWayfinding = (e: Event) => applyThread((e as CustomEvent).detail?.thread);
    window.addEventListener("kokumi:wayfinding", onWayfinding);
    return () => window.removeEventListener("kokumi:wayfinding", onWayfinding);
  }, []);

  function onTabKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      setTab((cur) => reduceDualLens(cur, { type: "toggle" }));
    }
  }

  function handleSelectGoal(goal: FitGoal) {
    setFit((cur) => reduceFit(cur, { type: "select_goal", goal }));
    setTab(goalSpec(goal).defaultLens);
  }

  return (
    <section
      id="wayfinding"
      className="surface-washi relative overflow-hidden border-b border-washi-hair py-20 lg:py-24"
      data-surface="washi"
      aria-label="Fit bench"
    >
      <div className="material-grain-washi" aria-hidden="true" />
      {desktopReady ? (
        <Suspense fallback={<canvas className={washiCls} aria-hidden="true" />}>
          <LazyWashiPlateSurface scene="dual-lens" attendKey={`${fit.goal}:${fit.host}:${tab}`} />
        </Suspense>
      ) : (
        <canvas className={washiCls} data-washi-status={mobileSkipped ? "disabled:mobile" : undefined} aria-hidden="true" />
      )}
      <div className="relative z-10 mx-auto max-w-6xl px-4">
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]" {...proofCue}>
          <FitGoalPicker title={title} body={body} selectedGoal={fit.goal} onSelectGoal={handleSelectGoal} />
          <div className="min-w-0 border border-washi-hair bg-washi-card" data-keep-clear>
            <div className="grid items-center gap-2 border-b border-washi-hair bg-washi px-4 py-3 sm:grid-cols-[auto_1fr]">
              <div
                className="inline-grid grid-flow-col border border-washi-hair bg-black/5 p-0.5"
                role="tablist"
                aria-label="Telemetry lens"
                onKeyDown={onTabKeyDown}
              >
                {(["human", "agent"] as const).map((choice) => (
                  <button
                    key={choice}
                    id={`dual-tab-${choice}`}
                    type="button"
                    role="tab"
                    aria-selected={tab === choice}
                    onClick={() => setTab((cur) => reduceDualLens(cur, { type: "select", tab: choice }))}
                    className={tabClass(tab === choice)}
                  >
                    {choice === "human" ? "Human View" : "Agent CLI"}
                  </button>
                ))}
              </div>
              <span className="font-mono text-xs text-sumi-muted sm:justify-self-end">/api/v1 fixture</span>
            </div>
            <DualLensPanels data={data} tab={tab} />
          </div>
        </div>
        <FitArtifactCard
          state={fit}
          onSelectHost={(host) => setFit((cur) => reduceFit(cur, { type: "select_host", host }))}
        />
      </div>
    </section>
  );
}
