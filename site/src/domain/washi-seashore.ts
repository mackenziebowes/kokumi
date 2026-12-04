import type { Framing, SizeMm, StrokeSpec, Vec2, Wrist } from "@mbsi/material-engine/washi";

export type N = number;
export type SeaCorner = "br" | "bl";
export interface CornerSeaConfig {
  readonly corner: SeaCorner;
  readonly seed: N;
}

const WRIST: Wrist = {
  tomeLoad: 1.9,
  tomeDwell: 0.08,
  haraiFlick: 0.92,
  speedThin: 0.28,
  wobbleMm: 0.48,
  tomeSwell: 0.34,
  landU: 0.05,
  liftU: 0.32,
};

export const clamp = (v: N, lo: N, hi: N) => Math.min(hi, Math.max(lo, v));
export const box = (n: N, f: N, lo: N, hi: N) => clamp(n * f, lo, Math.max(lo, hi));
export const margin = ({ widthMm: w, heightMm: h }: SizeMm) => clamp(Math.min(w, h) * 0.045, 4, 14);
export const mx = (corner: SeaCorner, fx: N) => (corner === "br" ? fx : 1 - fx);

export const pt = (p: SizeMm, fx: N, fy: N): Vec2 => {
  const m = margin(p);
  return { x: box(p.widthMm, fx, m, p.widthMm - m), y: box(p.heightMm, fy, m, p.heightMm - m) };
};

const edgePt = (p: SizeMm, x: N, y: N): Vec2 => ({
  x: clamp(x, 0.5, Math.max(0.5, p.widthMm - 0.5)),
  y: clamp(y, 0.5, Math.max(0.5, p.heightMm - 0.5)),
});

const SHORE_ANCHORS: readonly (readonly [N, N])[] = [
  [0.40, 0.98], [0.52, 0.88], [0.64, 0.74], [0.74, 0.56], [0.83, 0.36], [0.91, 0.17], [0.99, 0.03],
];

export function shoreStipplePts(p: SizeMm, corner: SeaCorner): Vec2[] {
  return SHORE_ANCHORS.map(([fx, fy]) => pt(p, mx(corner, fx), fy));
}

export interface BackAndForthOpts {
  readonly passes: number;
  readonly shiftTarget: Vec2;
  readonly depthRange: readonly [N, N];
  readonly jitterMm: N;
  readonly spec: Omit<StrokeSpec, "points" | "closed">;
}

export function backAndForthWash(basePoints: readonly Vec2[], p: SizeMm, opts: BackAndForthOpts): StrokeSpec {
  const [d0, d1] = opts.depthRange;
  const denom = Math.max(1, opts.passes - 1);
  const points: Vec2[] = [];

  for (let pass = 0; pass < opts.passes; pass++) {
    const depth = d0 + (d1 - d0) * (pass / denom);
    const ordered = pass % 2 === 0 ? basePoints : [...basePoints].reverse();
    for (let i = 0; i < ordered.length; i++) {
      const q = ordered[i]!;
      const wob = Math.sin(pass * 2.3 + i * 1.7) * opts.jitterMm;
      const x = q.x + (opts.shiftTarget.x - q.x) * depth + wob * (1 - depth * 0.65);
      const y = q.y + (opts.shiftTarget.y - q.y) * depth + wob * 0.8 * (1 - depth * 0.65);
      points.push(edgePt(p, x, y));
    }
  }

  return { ...opts.spec, closed: false, points };
}

function shoreCurl(p: SizeMm, f: Framing, corner: SeaCorner, seed: N, i: N): StrokeSpec {
  const u = i / 9;
  const anchor = SHORE_ANCHORS[Math.min(SHORE_ANCHORS.length - 1, Math.floor((i * 7) / 10))]!;
  const cx = clamp(anchor[0] + Math.sin(seed + i * 1.9) * 0.05, 0.38, 0.95);
  const cy = clamp(anchor[1] + Math.cos(seed + i * 1.3) * 0.05 + 0.03, 0.08, 0.94);
  const aspect = p.widthMm / Math.max(1, p.heightMm);
  const dir = (i % 2 === 0 ? 1 : -1) * (corner === "br" ? 1 : -1);
  const a0 = seed + i * 1.45;
  const sweep = dir * (2.6 + (i % 4) * 0.55);
  const r0 = 0.014;
  const r1 = 0.065 + (i % 3) * 0.02;
  const pts: Vec2[] = [];

  for (let k = 0; k < 7; k++) {
    const t = k / 6;
    const rad = r0 + (r1 - r0) * Math.pow(t, 0.85);
    const ang = a0 + sweep * t + Math.sin(t * Math.PI) * 0.16;
    const rx = (Math.cos(ang) * rad) / Math.max(0.85, aspect * 0.72);
    const ry = Math.sin(ang) * rad * 0.92;
    pts.push(pt(p, mx(corner, cx + rx), cy + ry));
  }

  const ordered = i % 2 === 0 ? pts : [...pts].reverse();
  return {
    points: ordered,
    closed: false,
    widthMm: clamp(f.unit * (0.044 + (i % 3) * 0.015), 8, 24),
    water: 1.45 + (1 - u) * 0.28,
    pigment: 0.22 + u * 0.15,
    speedMmPerS: Math.max(380, f.unit * 2.2),
    dryOut: 0.72 + (i % 4) * 0.05,
    wrist: WRIST,
  };
}

export function buildCornerSea(p: SizeMm, f: Framing, cfg: CornerSeaConfig): StrokeSpec[] {
  const base = shoreStipplePts(p, cfg.corner);
  const corner = edgePt(p, cfg.corner === "br" ? p.widthMm - 0.5 : 0.5, p.heightMm - 0.5);
  const flood = backAndForthWash(base, p, {
    passes: 8,
    shiftTarget: corner,
    depthRange: [0, 1],
    jitterMm: 2.8,
    spec: {
      widthMm: clamp(f.unit * 0.22, 16, 52),
      water: 1.95,
      pigment: 0.42,
      speedMmPerS: Math.max(4800, f.unit * 24),
      dryOut: 0.12,
      wrist: WRIST,
    },
  });
  const impasto = backAndForthWash(base, p, {
    passes: 6,
    shiftTarget: corner,
    depthRange: [0.4, 1],
    jitterMm: 2.0,
    spec: {
      widthMm: clamp(f.unit * 0.19, 14, 46),
      water: 1.65,
      pigment: 0.58,
      speedMmPerS: Math.max(4800, f.unit * 24),
      dryOut: 0.12,
      wrist: WRIST,
    },
  });
  const curls = Array.from({ length: 10 }, (_, i) => shoreCurl(p, f, cfg.corner, cfg.seed, i));
  return [flood, impasto, ...curls];
}
