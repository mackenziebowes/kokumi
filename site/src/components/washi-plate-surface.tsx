import { useEffect, useRef } from "react";
import { washiBootBlockReason } from "../domain/mobile-ua";
import type { WashiSceneKind } from "../domain/washi-scenes";
import {
  capWorkerDpr,
  collectKeepClearBoxes,
  INITIAL_WASHI_SURFACE,
  reduceWashiSurface,
  type WashiSurfaceEvent,
  type WashiSurfaceState,
  type WashiWorkerIn,
  type WashiWorkerOut,
} from "../domain/washi-worker-protocol";

export interface WashiPlateSurfaceProps {
  scene: WashiSceneKind;
  attendKey?: string | number;
}

export function WashiPlateSurface({ scene, attendKey }: WashiPlateSurfaceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const transferredRef = useRef<HTMLCanvasElement | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const stateRef = useRef<WashiSurfaceState>(INITIAL_WASHI_SURFACE);
  const attendedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.closest("section") ?? canvas?.parentElement;
    if (!canvas || !host) return;

    canvas.style.backgroundColor = "transparent";
    const blocked = washiBootBlockReason(typeof canvas.transferControlToOffscreen === "function");
    if (blocked) {
      canvas.dataset.washiStatus = blocked;
      return;
    }

    stateRef.current = INITIAL_WASHI_SURFACE;
    canvas.dataset.washiStatus = INITIAL_WASHI_SURFACE.status;

    const post = (msg: WashiWorkerIn, transfer?: Transferable[]) => {
      const w = workerRef.current;
      if (w) transfer ? w.postMessage(msg, transfer) : w.postMessage(msg);
    };

    const dispatch = (event: WashiSurfaceEvent) => {
      const next = reduceWashiSurface(stateRef.current, event);
      stateRef.current = next.state;
      canvas.dataset.washiStatus = next.state.status === "fallback" ? `fallback:${next.state.reason}` : next.state.status;
      if (next.state.status === "fallback" && import.meta.env.DEV) {
        console.warn("[washi]", scene, next.state.reason);
      }
      switch (next.effect) {
        case "boot": bootWorker(); break;
        case "pause": post({ type: "pause" }); break;
        case "resume": post({ type: "resume" }); break;
        case "terminate":
          if (workerRef.current) { post({ type: "dispose" }); workerRef.current.terminate(); workerRef.current = null; }
          canvas.style.backgroundColor = "transparent";
          break;
        case "none": break;
        default: throw new Error(`Unhandled effect: ${String(next.effect)}`);
      }
    };

    const bootWorker = () => {
      if (transferredRef.current === canvas) {
        dispatch({ type: "worker-fallback", reason: "canvas-already-transferred" });
        return;
      }
      let offscreen: OffscreenCanvas;
      try {
        offscreen = canvas.transferControlToOffscreen();
        transferredRef.current = canvas;
      } catch {
        dispatch({ type: "worker-fallback", reason: "transfer-failed" });
        return;
      }

      const w = new Worker(new URL("../workers/washi-surface.worker.ts", import.meta.url), { type: "module" });
      workerRef.current = w;
      w.onmessage = (e: MessageEvent<WashiWorkerOut>) =>
        dispatch(e.data.type === "ready" ? { type: "worker-ready" } : { type: "worker-fallback", reason: e.data.reason });
      w.onerror = () => dispatch({ type: "worker-fallback", reason: "worker-error" });

      const rect = host.getBoundingClientRect();
      const targets = Array.from(host.querySelectorAll("[data-keep-clear]"), (el) => el.getBoundingClientRect());
      post(
        {
          type: "init",
          canvas: offscreen,
          scene,
          ...size(rect),
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          keepClear: collectKeepClearBoxes(rect, targets),
        },
        [offscreen],
      );
    };

    const size = (r: DOMRect) => ({
      width: Math.max(1, canvas.clientWidth || r.width),
      height: Math.max(1, canvas.clientHeight || r.height),
      dpr: capWorkerDpr(window.devicePixelRatio || 1),
    });

    const io = new IntersectionObserver(
      (entries) => dispatch({ type: "visibility", visible: entries.some((e) => e.isIntersecting) }),
      { rootMargin: "120px 0px" },
    );
    io.observe(host);

    const ro = new ResizeObserver(() => {
      if (workerRef.current) post({ type: "resize", ...size(host.getBoundingClientRect()) });
    });
    ro.observe(host);

    return () => {
      io.disconnect();
      ro.disconnect();
      dispatch({ type: "dispose" });
    };
  }, [scene]);

  useEffect(() => {
    if (!attendedRef.current) {
      attendedRef.current = true;
      return;
    }
    if (stateRef.current.status === "active") {
      workerRef.current?.postMessage({ type: "attend" } satisfies WashiWorkerIn);
    }
  }, [attendKey]);

  return (
    <canvas
      key={scene}
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[1] block h-full w-full"
      aria-hidden="true"
    />
  );
}
