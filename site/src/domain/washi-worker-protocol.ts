import type { KeepClearBox } from "@mbsi/material-engine/washi";
import type { WashiSceneKind } from "./washi-scenes";

export type WashiWorkerIn =
  | {
      readonly type: "init";
      readonly canvas: OffscreenCanvas;
      readonly scene: WashiSceneKind;
      readonly width: number;
      readonly height: number;
      readonly dpr: number;
      readonly reducedMotion: boolean;
      readonly keepClear: readonly KeepClearBox[];
    }
  | { readonly type: "resize"; readonly width: number; readonly height: number; readonly dpr: number }
  | { readonly type: "pause" }
  | { readonly type: "resume" }
  | { readonly type: "attend" }
  | { readonly type: "dispose" };

export type WashiWorkerOut =
  | { readonly type: "ready" }
  | { readonly type: "fallback"; readonly reason: string };

export type WashiSurfaceState =
  | { readonly status: "idle" }
  | { readonly status: "booting"; readonly visible: boolean }
  | { readonly status: "active" }
  | { readonly status: "paused" }
  | { readonly status: "fallback"; readonly reason: string }
  | { readonly status: "disposed" };

export type WashiSurfaceEvent =
  | { readonly type: "visibility"; readonly visible: boolean }
  | { readonly type: "worker-ready" }
  | { readonly type: "worker-fallback"; readonly reason: string }
  | { readonly type: "dispose" };

export type WashiSurfaceEffect = "none" | "boot" | "pause" | "resume" | "terminate";

export const INITIAL_WASHI_SURFACE: WashiSurfaceState = { status: "idle" };

/** Explicit lifecycle reducer for offscreen Washi worker management. */
export function reduceWashiSurface(
  state: WashiSurfaceState,
  event: WashiSurfaceEvent,
): { readonly state: WashiSurfaceState; readonly effect: WashiSurfaceEffect } {
  if (event.type === "dispose") {
    return { state: { status: "disposed" }, effect: "terminate" };
  }
  if (state.status === "disposed") {
    return { state, effect: "none" };
  }
  if (event.type === "worker-fallback") {
    return { state: { status: "fallback", reason: event.reason }, effect: "terminate" };
  }

  switch (state.status) {
    case "idle":
      if (event.type === "visibility" && event.visible) {
        return { state: { status: "booting", visible: true }, effect: "boot" };
      }
      return { state, effect: "none" };

    case "booting":
      if (event.type === "visibility") {
        return { state: { status: "booting", visible: event.visible }, effect: "none" };
      }
      if (event.type === "worker-ready") {
        return state.visible
          ? { state: { status: "active" }, effect: "none" }
          : { state: { status: "paused" }, effect: "pause" };
      }
      return { state, effect: "none" };

    case "active":
      if (event.type === "visibility" && !event.visible) {
        return { state: { status: "paused" }, effect: "pause" };
      }
      return { state, effect: "none" };

    case "paused":
      if (event.type === "visibility" && event.visible) {
        return { state: { status: "active" }, effect: "resume" };
      }
      return { state, effect: "none" };

    case "fallback":
      return { state, effect: "none" };
    default:
      throw new Error(`Unhandled washi worker state: ${JSON.stringify(state)}`);
  }
}

/** Cap worker DPR to keep offscreen WebGPU fillrate bounded on HiDPI screens. */
export function capWorkerDpr(rawDpr: number): number {
  if (!Number.isFinite(rawDpr)) return 1;
  return Math.min(1.5, Math.max(1, rawDpr));
}

export interface BoxRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Normalize DOM bounding boxes relative to host container for keep-clear regions. */
export function collectKeepClearBoxes(
  hostRect: BoxRect,
  targetRects: Iterable<BoxRect>,
  maxBoxes = 8,
  featherMm = 14,
  minContrastRatio = 4.5,
): KeepClearBox[] {
  if (hostRect.width <= 0 || hostRect.height <= 0) return [];
  const boxes: KeepClearBox[] = [];
  for (const r of targetRects) {
    if (boxes.length >= maxBoxes) break;
    const x = Math.max(0, Math.min(1, (r.left - hostRect.left) / hostRect.width));
    const y = Math.max(0, Math.min(1, (r.top - hostRect.top) / hostRect.height));
    const width = Math.max(0, Math.min(1 - x, r.width / hostRect.width));
    const height = Math.max(0, Math.min(1 - y, r.height / hostRect.height));
    if (width > 0 && height > 0) {
      boxes.push({ x, y, width, height, featherMm, minContrastRatio });
    }
  }
  return boxes;
}
