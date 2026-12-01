import { useEffect, useReducer, useRef } from "react";
import { createScrollSpyObserver } from "../adapters/scroll-spy-observer";
import {
  minimapInitial,
  minimapProgress,
  minimapReduce,
  type MinimapSection,
} from "../domain/doc-minimap";
import { DesktopMinimapRail } from "./doc-minimap-views";
import { MobileMinimapBar } from "./doc-minimap-mobile";

export function DocMinimap({
  sections,
  variant,
}: {
  sections: readonly MinimapSection[];
  variant: "mobile" | "desktop";
}) {
  const [state, dispatch] = useReducer(minimapReduce, sections, (s) => minimapInitial(s));
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !window.location.hash) return;
    dispatch({ type: "jump", id: window.location.hash.slice(1) });
    const t = window.setTimeout(() => dispatch({ type: "jump_settled" }), 450);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    let stop: (() => void) | null = null;
    const sync = () => {
      stop?.();
      stop = null;
      const shouldRun = variant === "desktop" ? mq.matches : !mq.matches;
      if (!shouldRun) return;
      stop = createScrollSpyObserver().observe(
        sections.map((s) => s.id),
        (sig) => dispatch(sig),
      );
    };
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      stop?.();
    };
  }, [sections, variant]);

  useEffect(() => {
    if (state.mode.kind !== "jumping") return;
    const t = window.setTimeout(() => dispatch({ type: "jump_settled" }), 650);
    return () => window.clearTimeout(t);
  }, [state.mode]);

  useEffect(() => {
    if (variant !== "mobile" || !state.drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dispatch({ type: "close_drawer" });
    };
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && e.target instanceof Node && !rootRef.current.contains(e.target)) {
        dispatch({ type: "close_drawer" });
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [variant, state.drawerOpen]);

  if (!sections.length) return null;
  const active = sections.find((s) => s.id === state.activeId) ?? sections[0];

  if (variant === "mobile") {
    return (
      <MobileMinimapBar
        rootRef={rootRef}
        sections={sections}
        active={active}
        activeId={state.activeId}
        drawerOpen={state.drawerOpen}
        progress={minimapProgress(state)}
        dispatch={dispatch}
      />
    );
  }

  return <DesktopMinimapRail sections={sections} activeId={state.activeId} dispatch={dispatch} />;
}
