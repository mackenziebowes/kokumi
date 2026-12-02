import { useEffect, useRef } from "react";

interface InkDot {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  alpha: number;
}

export function WashiInkCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !parent || !ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dots: InkDot[] = [];
    let width = 0;
    let height = 0;
    let inkColor = "rgb(24, 29, 38)";

    function resize() {
      if (!canvas || !parent || !ctx) return;
      const cssInk = getComputedStyle(canvas).getPropertyValue("--sumi").trim();
      if (cssInk) inkColor = cssInk;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = parent.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (dots.length === 0 && width > 0 && height > 0) {
        for (let i = 0; i < 360; i++) {
          dots.push({
            x: width * (0.45 + Math.random() * 0.55),
            y: Math.random() * height,
            r: 0.6 + Math.random() * 1.35,
            speed: 0.14 + Math.random() * 0.24,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.1 + Math.random() * 0.22,
          });
        }
      }
    }

    const startTs = performance.now();
    let rafId = 0;

    function tick(now: number) {
      if (!ctx || width <= 0 || height <= 0) return;
      const t = (now - startTs) * 0.0005;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = inkColor;
      for (const d of dots) {
        d.x -= d.speed;
        d.y += Math.sin(d.x * 0.008 + t + d.phase) * 0.18;
        if (d.x < width * 0.42) d.x = width + 10;
        ctx.globalAlpha = d.alpha;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!reducedMotion) rafId = requestAnimationFrame(tick);
    }

    resize();
    window.addEventListener("resize", resize);
    if (reducedMotion) tick(startTs + 500);
    else rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full opacity-45" aria-hidden="true" />;
}
