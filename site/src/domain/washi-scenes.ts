import type {
  BrassSource, FlowModelKind, Framing, HairPrim, Hairline, LookPresetName,
  PaperPresetName, PhysicalScale, SizeMm, StippleFieldOp, StippleSource, StrokeSource,
} from "@mbsi/material-engine/washi";
import { buildCornerSea, clamp, margin, mx, pt, shoreStipplePts, type N, type SeaCorner } from "./washi-seashore";

export type WashiSceneKind = "dual-lens" | "signal-horizon";

export const SITE_WASHI_SCALE: PhysicalScale = {
  cssPxPerMm: 4,
  flowTexelsPerMm: 2,
  paperTexelsPerMm: 4,
  paperTileMm: 192,
};

export interface WashiSceneConfig {
  readonly kind: WashiSceneKind;
  readonly look: LookPresetName;
  readonly framing: "hero" | "plate";
  readonly paper: PaperPresetName;
  readonly flow: FlowModelKind;
  readonly scale: PhysicalScale;
  readonly fallbackColor: string;
  readonly scrubMs: number;
  readonly composition: StrokeSource;
  readonly stipple: StippleSource;
  readonly brass: BrassSource;
}

type R = [N, N, N, N];
interface SceneDef {
  readonly look: LookPresetName;
  readonly corner: SeaCorner;
  readonly seed: N;
  readonly grad: readonly [N, N, N];
}

const rule = (prims: readonly HairPrim[], ...r: R): Hairline => ({
  prims, pressure: r[0], weightCss: r[1], delayS: r[2], durationS: r[3],
});
const seg = (p: SizeMm, x1: N, y1: N, x2: N, y2: N, ...r: R) =>
  rule([{ kind: "line", a: pt(p, x1, y1), b: pt(p, x2, y2) }], ...r);
const ctrArc = (p: SizeMm, f: Framing, share: N, start: N, sweep: N, ...r: R): Hairline => {
  const m = margin(p);
  const c = pt(p, f.cx / p.widthMm, f.cy / p.heightMm);
  const maxR = Math.max(1, Math.min(c.x - m, p.widthMm - m - c.x, c.y - m, p.heightMm - m - c.y));
  return rule([{ kind: "arc", c, r: clamp(f.unit * share, 1, maxR), start, sweep }], ...r);
};

const SCENES: Readonly<Record<WashiSceneKind, SceneDef>> = {
  "dual-lens": {
    look: "morning-raking",
    corner: "br",
    seed: 0.4,
    grad: [2.25, -1.05, 0.52],
  },
  "signal-horizon": {
    look: "window-transmitted",
    corner: "bl",
    seed: 2.3,
    grad: [Math.PI - 2.25, -0.95, 0.48],
  },
};

function buildStipple(p: SizeMm, corner: SeaCorner, [angleRad, start, end]: readonly [N, N, N]): StippleFieldOp[] {
  const rad = clamp(Math.min(p.widthMm, p.heightMm) * 0.055, 7, 16);
  const shore = shoreStipplePts(p, corner);
  const inner = shore.slice(1, 6).map((q) => ({
    x: clamp(q.x + (corner === "br" ? 0.04 : -0.04) * p.widthMm, margin(p), p.widthMm - margin(p)),
    y: clamp(q.y + 0.04 * p.heightMm, margin(p), p.heightMm - margin(p)),
  }));
  const ax = corner === "br" ? p.widthMm * 0.54 : p.widthMm * 0.02;
  return [
    { kind: "gradient", angleRad, start, end, driftHz: 0 },
    { kind: "stroke", points: shore, radius: rad, flowSpeed: 0 },
    { kind: "stroke", points: inner, radius: rad * 0.72, flowSpeed: 0 },
    {
      kind: "area",
      bounds: { x: ax, y: p.heightMm * 0.46, width: p.widthMm * 0.44, height: p.heightMm * 0.50 },
      falloff: clamp(Math.min(p.widthMm, p.heightMm) * 0.09, 7, 18),
      density: 0.42,
      breatheHz: 0,
    },
  ];
}

function buildBrass(p: SizeMm, f: Framing, corner: SeaCorner): Hairline[] {
  const dir = corner === "br" ? 1 : -1;
  return [
    seg(p, 0.06, 0.50, 0.94, 0.50, 0.78, 0.95, 0.15, 1.3),
    ctrArc(p, f, 0.22, -2.2 * dir, 4.4 * dir, 0.86, 1.0, 0.45, 1.8),
    ctrArc(p, f, 0.34, -1.85 * dir, 3.9 * dir, 0.74, 0.9, 0.85, 2.0),
    ctrArc(p, f, 0.46, -2.5 * dir, 3.2 * dir, 0.62, 0.82, 1.25, 2.15),
    seg(p, mx(corner, 0.50), 0.10, mx(corner, 0.50), 0.90, 0.55, 0.85, 1.5, 1.25),
  ];
}

export function washiSceneFor(kind: WashiSceneKind): WashiSceneConfig {
  const s = SCENES[kind];
  return {
    kind,
    look: s.look,
    framing: "hero",
    paper: "kozo-noise",
    flow: "diffusion",
    scale: SITE_WASHI_SCALE,
    fallbackColor: "transparent",
    scrubMs: 900,
    composition: (p, f) => buildCornerSea(p, f, { corner: s.corner, seed: s.seed }),
    stipple: (p) => buildStipple(p, s.corner, s.grad),
    brass: (p, f) => buildBrass(p, f, s.corner),
  };
}
