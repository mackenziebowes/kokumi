import { describe, expect, test } from "bun:test";
import {
  capWorkerDpr,
  collectKeepClearBoxes,
  INITIAL_WASHI_SURFACE,
  reduceWashiSurface,
  type WashiSurfaceState,
} from "./washi-worker-protocol";

describe("washi surface worker state machine", () => {
  test("boots on first visibility and transitions to active on ready", () => {
    const s1 = reduceWashiSurface(INITIAL_WASHI_SURFACE, { type: "visibility", visible: false });
    expect(s1.state).toEqual({ status: "idle" });
    expect(s1.effect).toBe("none");

    const s2 = reduceWashiSurface(s1.state, { type: "visibility", visible: true });
    expect(s2.state).toEqual({ status: "booting", visible: true });
    expect(s2.effect).toBe("boot");

    const s3 = reduceWashiSurface(s2.state, { type: "worker-ready" });
    expect(s3.state).toEqual({ status: "active" });
    expect(s3.effect).toBe("none");
  });

  test("pauses immediately if scrolled offscreen while booting", () => {
    const booting = reduceWashiSurface(INITIAL_WASHI_SURFACE, { type: "visibility", visible: true }).state;
    const hidden = reduceWashiSurface(booting, { type: "visibility", visible: false });
    expect(hidden.state).toEqual({ status: "booting", visible: false });
    expect(hidden.effect).toBe("none");

    const ready = reduceWashiSurface(hidden.state, { type: "worker-ready" });
    expect(ready.state).toEqual({ status: "paused" });
    expect(ready.effect).toBe("pause");
  });

  test("toggles between active and paused on visibility changes", () => {
    const active: WashiSurfaceState = { status: "active" };
    const paused = reduceWashiSurface(active, { type: "visibility", visible: false });
    expect(paused.state).toEqual({ status: "paused" });
    expect(paused.effect).toBe("pause");

    const samePaused = reduceWashiSurface(paused.state, { type: "visibility", visible: false });
    expect(samePaused.state).toEqual({ status: "paused" });
    expect(samePaused.effect).toBe("none");

    const resumed = reduceWashiSurface(paused.state, { type: "visibility", visible: true });
    expect(resumed.state).toEqual({ status: "active" });
    expect(resumed.effect).toBe("resume");
  });

  test("terminates worker on fallback or dispose", () => {
    const booting: WashiSurfaceState = { status: "booting", visible: true };
    const fb = reduceWashiSurface(booting, { type: "worker-fallback", reason: "no-webgpu" });
    expect(fb.state).toEqual({ status: "fallback", reason: "no-webgpu" });
    expect(fb.effect).toBe("terminate");

    const afterFb = reduceWashiSurface(fb.state, { type: "visibility", visible: true });
    expect(afterFb.state).toEqual({ status: "fallback", reason: "no-webgpu" });
    expect(afterFb.effect).toBe("none");

    const disposed = reduceWashiSurface({ status: "active" }, { type: "dispose" });
    expect(disposed.state).toEqual({ status: "disposed" });
    expect(disposed.effect).toBe("terminate");

    const afterDisposeFb = reduceWashiSurface(disposed.state, { type: "worker-fallback", reason: "late" });
    expect(afterDisposeFb.state).toEqual({ status: "disposed" });
    expect(afterDisposeFb.effect).toBe("none");
  });
});

describe("washi worker helpers", () => {
  test("capWorkerDpr clamps device pixel ratio to [1, 1.5]", () => {
    expect(capWorkerDpr(0.5)).toBe(1);
    expect(capWorkerDpr(1)).toBe(1);
    expect(capWorkerDpr(1.25)).toBe(1.25);
    expect(capWorkerDpr(2)).toBe(1.5);
    expect(capWorkerDpr(3)).toBe(1.5);
    expect(capWorkerDpr(Number.NaN)).toBe(1);
  });

  test("collectKeepClearBoxes normalizes and bounds target rects", () => {
    const host = { left: 100, top: 200, width: 1000, height: 500 };
    const boxes = collectKeepClearBoxes(host, [
      { left: 200, top: 250, width: 400, height: 100 },
      { left: 50, top: 150, width: 200, height: 100 },
      { left: 100, top: 200, width: 0, height: 50 },
    ]);
    expect(boxes).toHaveLength(2);
    expect(boxes[0]).toEqual({
      x: 0.1,
      y: 0.1,
      width: 0.4,
      height: 0.2,
      featherMm: 14,
      minContrastRatio: 4.5,
    });
    expect(boxes[1]).toEqual({
      x: 0,
      y: 0,
      width: 0.2,
      height: 0.2,
      featherMm: 14,
      minContrastRatio: 4.5,
    });
    expect(collectKeepClearBoxes({ left: 0, top: 0, width: 0, height: 100 }, [])).toEqual([]);
  });
});
