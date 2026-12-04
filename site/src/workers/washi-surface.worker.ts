import type { WashiSurfaceHandle } from "@mbsi/material-engine/washi";
import { washiSceneFor } from "../domain/washi-scenes";
import type { WashiWorkerIn, WashiWorkerOut } from "../domain/washi-worker-protocol";

interface WorkerScope {
  postMessage(msg: WashiWorkerOut): void;
  onmessage: ((e: MessageEvent<WashiWorkerIn>) => void) | null;
  close(): void;
}

const scope = self as unknown as WorkerScope;

let cssWidth = 1;
let cssHeight = 1;
let dpr = 1;
let handle: WashiSurfaceHandle | null = null;
let disposed = false;
let pendingPaused = false;

function ensureWindowShim(): void {
  const g = globalThis as { window?: unknown };
  if (typeof g.window !== "undefined") return;
  g.window = {
    get devicePixelRatio() {
      return dpr;
    },
    removeEventListener: () => undefined,
  };
}

function attachCanvasProps(canvas: OffscreenCanvas): HTMLCanvasElement {
  Object.defineProperties(canvas, {
    clientWidth: { get: () => cssWidth, configurable: true },
    clientHeight: { get: () => cssHeight, configurable: true },
    style: { value: {}, writable: true, configurable: true },
  });
  return canvas as unknown as HTMLCanvasElement;
}

async function initSurface(msg: Extract<WashiWorkerIn, { type: "init" }>): Promise<void> {
  cssWidth = Math.max(1, msg.width);
  cssHeight = Math.max(1, msg.height);
  dpr = msg.dpr;
  ensureWindowShim();
  const canvas = attachCanvasProps(msg.canvas);

  try {
    const { mountWashiSurface } = await import("@mbsi/material-engine/washi");
    if (disposed) return;

    const cfg = washiSceneFor(msg.scene);
    const mounted = await mountWashiSurface(canvas, {
      look: cfg.look,
      framing: cfg.framing,
      paper: cfg.paper,
      flow: cfg.flow,
      scale: cfg.scale,
      composition: cfg.composition,
      stipple: cfg.stipple,
      brass: cfg.brass,
      keepClear: msg.keepClear,
      fallbackColor: cfg.fallbackColor,
      reducedMotion: msg.reducedMotion,
      listenPointer: false,
      listenScroll: false,
    });

    if (disposed) {
      mounted.dispose();
      return;
    }
    if (mounted.kind !== "webgpu") {
      mounted.dispose();
      scope.postMessage({ type: "fallback", reason: "webgpu-unavailable" });
      return;
    }

    handle = mounted;
    if (pendingPaused) handle.pause();
    if (cfg.scrubMs > 0 && !msg.reducedMotion) {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!disposed && handle === mounted) mounted.scrubToMs(cfg.scrubMs);
        }),
      );
    }
    scope.postMessage({ type: "ready" });
  } catch (err) {
    if (disposed) return;
    const reason = err instanceof Error ? err.message : String(err);
    scope.postMessage({ type: "fallback", reason });
  }
}

scope.onmessage = (e: MessageEvent<WashiWorkerIn>) => {
  const msg = e.data;
  switch (msg.type) {
    case "init":
      void initSurface(msg);
      break;
    case "resize":
      cssWidth = Math.max(1, msg.width);
      cssHeight = Math.max(1, msg.height);
      dpr = msg.dpr;
      break;
    case "pause":
      pendingPaused = true;
      handle?.pause();
      break;
    case "resume":
      pendingPaused = false;
      handle?.resume();
      break;
    case "attend":
      if (!pendingPaused) handle?.attendScroll();
      break;
    case "dispose":
      disposed = true;
      handle?.dispose();
      handle = null;
      scope.close();
      break;
    default:
      throw new Error(`Unhandled washi worker message: ${JSON.stringify(msg)}`);
  }
};
