import { useEffect, useRef } from "react";
import type { WashiSurfaceHandle } from "@mbsi/material-engine/washi";
import { washiSceneFor, type WashiSceneKind } from "../domain/washi-scenes";

export interface WashiPlateSurfaceProps {
  scene: WashiSceneKind;
  attendKey?: string | number;
}

export function WashiPlateSurface({ scene, attendKey }: WashiPlateSurfaceProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const handleRef = useRef<WashiSurfaceHandle | null>(null);
  const attendedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.closest("section") ?? canvas?.parentElement;
    if (!canvas || !host) return;

    let disposed = false;
    const cfg = washiSceneFor(scene);

    void import("@mbsi/material-engine/washi")
      .then(({ boxesFromElements, mountWashiSurface }) => {
        if (disposed) return null;
        const keepClear = boxesFromElements(host, host.querySelectorAll("[data-keep-clear]"));
        return mountWashiSurface(canvas, {
          look: cfg.look,
          framing: cfg.framing,
          composition: cfg.composition,
          stipple: cfg.stipple,
          brass: cfg.brass,
          keepClear,
          fallbackColor: cfg.fallbackColor,
        });
      })
      .then((handle) => {
        if (!handle) return;
        if (disposed) {
          handle.dispose();
          return;
        }
        handleRef.current = handle;
      })
      .catch(() => {
        canvas.style.backgroundColor = "transparent";
      });

    return () => {
      disposed = true;
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, [scene]);

  useEffect(() => {
    if (!attendedRef.current) {
      attendedRef.current = true;
      return;
    }
    handleRef.current?.attendScroll();
  }, [attendKey]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[1] block h-full w-full"
      aria-hidden="true"
    />
  );
}
