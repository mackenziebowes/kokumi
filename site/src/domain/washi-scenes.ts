import type {
  BrassSource, FlowModelKind, Framing, HairPrim, Hairline, LookPresetName,
  PaperPresetName, PhysicalScale, SizeMm, StippleFieldOp, StippleSource,
  StrokeSource, StrokeSpec, Vec2, Wrist,
} from "@mbsi/material-engine/washi";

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
  readonly composition: StrokeSource;
  readonly stipple: StippleSource;
  readonly brass: BrassSource;
}

type N = number;
type R = [N, N, N, N];
type S = [[N, N][], N, N, N, N, N];
type A = [N, N, N, N, N];
type SceneBody = [LookPresetName, S[], [N, N, N], A[], BrassSource];

const WRIST: Wrist = { tomeLoad: 1.6, tomeDwell: 0.25, haraiFlick: 0.9, speedThin: 0.3, wobbleMm: 0.35, tomeSwell: 0.22, landU: 0.03, liftU: 0.3 };
const clamp = (v: N, lo: N, hi: N) => Math.min(hi, Math.max(lo, v));
const box = (n: N, f: N, lo: N, hi: N) => clamp(n * f, lo, Math.max(lo, hi));
const margin = ({ widthMm: w, heightMm: h }: SizeMm) => clamp(Math.min(w, h) * 0.06, 4, 14);
const pt = (p: SizeMm, fx: N, fy: N): Vec2 => { const m = margin(p); return { x: box(p.widthMm, fx, m, p.widthMm - m), y: box(p.heightMm, fy, m, p.heightMm - m) }; };
const area = ({ widthMm: w, heightMm: h }: SizeMm, [fx, fy, fw, fh, density]: A): StippleFieldOp => {
  const x = box(w, fx, 0, w - 1), y = box(h, fy, 0, h - 1);
  return { kind: "area", bounds: { x, y, width: box(w, fw, 1, w - x), height: box(h, fh, 1, h - y) }, falloff: clamp(Math.min(w, h) * 0.08, 6, 18), density, breatheHz: 0 };
};
const stroke = (p: SizeMm, f: Framing, [pts, share, water, pigment, speed, dryOut]: S): StrokeSpec => (
  { points: pts.map(([x, y]) => pt(p, x, y)), closed: false, widthMm: clamp(f.unit * share, 3.2, 13.5), water, pigment, speedMmPerS: Math.max(80, f.unit * speed), dryOut, wrist: WRIST }
);
const rule = (prims: readonly HairPrim[], ...r: R): Hairline => ({ prims, pressure: r[0], weightCss: r[1], delayS: r[2], durationS: r[3] });
const ctrArc = (p: SizeMm, f: Framing, share: N, start: N, sweep: N, ...r: R): Hairline => {
  const m = margin(p), c = pt(p, f.cx / p.widthMm, f.cy / p.heightMm);
  return rule([{ kind: "arc", c, r: clamp(f.unit * share, 1, Math.max(1, Math.min(c.x - m, p.widthMm - m - c.x, c.y - m, p.heightMm - m - c.y))), start, sweep }], ...r);
};
const seg = (p: SizeMm, x1: N, y1: N, x2: N, y2: N, ...r: R) => rule([{ kind: "line", a: pt(p, x1, y1), b: pt(p, x2, y2) }], ...r);

const SCENES: Readonly<Record<WashiSceneKind, SceneBody>> = {
  "dual-lens": [
    "morning-raking",
    [
      [[[0.08,0.22],[0.34,0.14],[0.64,0.25],[0.91,0.16]], 0.044, 1.15, 0.3, 0.68, 0.88],
      [[[0.54,0.8],[0.72,0.73],[0.91,0.82]], 0.035, 1.05, 0.26, 0.76, 0.94],
    ],
    [2.05, -1.05, 0.46],
    [[0.62,0.08,0.28,0.22,0.52], [0.06,0.68,0.26,0.22,0.44]],
    (p, f) => {
      const m = margin(p), k = pt(p, 0.88, 0.88), cr = Math.min(5, Math.min(p.widthMm, p.heightMm) * 0.035), cx = k.x - cr, cy = k.y - cr;
      return [
        seg(p, 0.06, 0.09, 0.46, 0.09, 0.9, 1.1, 0.2, 1.15),
        ctrArc(p, f, 0.36, -1.85, 4.35, 0.82, 0.95, 0.65, 2.1),
        rule([
          { kind: "line", a: { x: clamp(p.widthMm * 0.68, m, cx), y: k.y }, b: { x: cx, y: k.y } },
          { kind: "arc", c: { x: cx, y: cy }, r: cr, start: Math.PI / 2, sweep: -Math.PI / 2 },
          { kind: "line", a: { x: k.x, y: cy }, b: { x: k.x, y: Math.max(m, cy - cr * 3) } },
        ], 0.52, 0.85, 1.5, 1.25),
      ];
    },
  ],
  "signal-horizon": [
    "window-transmitted",
    [
      [[[0.07,0.44],[0.35,0.41],[0.65,0.45],[0.93,0.4]], 0.045, 1.18, 0.28, 0.72, 0.86],
      [[[0.14,0.66],[0.48,0.63],[0.86,0.67]], 0.032, 0.98, 0.24, 0.82, 0.93],
    ],
    [Math.PI * 0.52, -0.85, 0.42],
    [[0.1,0.34,0.78,0.22,0.45]],
    (p, f) => [
      seg(p, 0.06, 0.14, 0.92, 0.14, 0.85, 1.0, 0.2, 1.25),
      ctrArc(p, f, 0.38, -2.45, 2.15, 0.88, 1.05, 0.65, 1.9),
      seg(p, 0.08, 0.86, 0.56, 0.86, 0.65, 0.9, 1.35, 1.15),
    ],
  ],
};

export function washiSceneFor(kind: WashiSceneKind): WashiSceneConfig {
  const [look, strokes, [angleRad, start, end], areas, brass] = SCENES[kind];
  return {
    kind, look, framing: "hero", paper: "kozo-noise", flow: "diffusion", scale: SITE_WASHI_SCALE,
    fallbackColor: "transparent",
    composition: (p, f) => strokes.map((s) => stroke(p, f, s)),
    stipple: (p) => [{ kind: "gradient", angleRad, start, end, driftHz: 0 }, ...areas.map((a) => area(p, a))],
    brass,
  };
}
