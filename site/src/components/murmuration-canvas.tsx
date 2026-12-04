import { useEffect, useRef } from "react";
import { createCallouts, createParticles, stepMurmuration, type MurmurationState } from "../adapters/murmuration-engine";
import type { ChoreographyMode } from "../domain/hero-lens";
import { isMobileBrowser } from "../domain/mobile-ua";

export function MurmurationCanvas({ choreography = "split" }: { choreography?: ChoreographyMode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const choreographyRef = useRef<ChoreographyMode>(choreography);
  const redrawRef = useRef<(() => void) | null>(null);
  choreographyRef.current = choreography;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (isMobileBrowser()) {
      canvas.dataset.murmurationStatus = "disabled:mobile";
      return;
    }
    const parent = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    if (!parent || !ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const state: MurmurationState = {
      w: 0,
      h: 0,
      mx: 0,
      blend: 1,
      particles: [],
      callouts: createCallouts(),
    };

    function resize() {
      if (!canvas || !parent || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = parent.getBoundingClientRect();
      state.w = rect.width;
      state.h = rect.height;
      state.mx = rect.width * (rect.width < 960 ? 0.86 : 0.56);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (state.particles.length === 0 && state.w > 0 && state.h > 0) {
        state.particles = createParticles(1200, state.w, state.h, state.mx);
      }
    }

    const startTs = performance.now();
    let rafId = 0;

    function tick(now: number) {
      if (!ctx) return;
      stepMurmuration(ctx, state, choreographyRef.current, (now - startTs) * 0.001);
      if (!reducedMotion) rafId = requestAnimationFrame(tick);
    }

    redrawRef.current = () => {
      if (!reducedMotion) return;
      for (let i = 0; i < 40; i++) tick(startTs + i * 16);
    };

    resize();
    window.addEventListener("resize", resize);
    if (reducedMotion) {
      for (let i = 0; i < 65; i++) tick(startTs + i * 16);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      redrawRef.current = null;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  useEffect(() => {
    redrawRef.current?.();
  }, [choreography]);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />;
}
