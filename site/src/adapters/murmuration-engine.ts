import { HERO_TRACKS, PINNED_CALLOUT_TRACKS, type LensMode } from "../domain/hero-lens";

export interface Particle {
  band: number;
  trackIdx: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  alpha: number;
  crossed: boolean;
  flash: number;
}

const VERIFIED = [0, 1, 2, 6];
const CLAIMED = [3, 4];

function pickBand(): number {
  const r = Math.random();
  return r < 0.54 ? 0 : r < 0.82 ? 1 : 2;
}

function reset(p: Particle, w: number, h: number, mx: number, init: boolean) {
  const band = pickBand();
  p.band = band;
  p.trackIdx = band === 0 ? VERIFIED[Math.floor(Math.random() * 4)] : band === 1 ? CLAIMED[Math.floor(Math.random() * 2)] : 5;
  p.x = init ? Math.random() * w : -Math.random() * 140;
  p.crossed = p.x >= mx;
  p.y = p.crossed ? h * HERO_TRACKS[p.trackIdx].ratio : h * (0.14 + Math.random() * 0.72);
  p.vx = p.crossed ? 1.55 : 0.85 + Math.random() * 0.95;
  p.vy = p.crossed ? 0 : (Math.random() - 0.5) * 0.6;
  p.size = band === 2 ? 1.2 + Math.random() : 0.7 + Math.random() * 1.3;
  p.phase = Math.random() * Math.PI * 2;
  p.alpha = 0.35 + Math.random() * 0.52;
  p.flash = 0;
}

export function createParticles(count: number, w: number, h: number, mx: number): Particle[] {
  const out: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const p = {} as Particle;
    reset(p, w, h, mx, true);
    out.push(p);
  }
  return out;
}

export function createCallouts() {
  return PINNED_CALLOUT_TRACKS.map((trackIdx, i) => ({ trackIdx, offset: 42 + i * 115 }));
}

function drawMeridian(ctx: CanvasRenderingContext2D, w: number, h: number, mx: number, blend: number) {
  const vis = 0.25 + 0.75 * blend;
  ctx.fillStyle = `rgba(235, 231, 222, ${0.03 * vis})`;
  ctx.fillRect(mx - 6, 0, 12, h);
  ctx.strokeStyle = `rgba(235, 231, 222, ${0.42 * vis})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(mx, 0);
  ctx.lineTo(mx, h);
  ctx.stroke();

  ctx.strokeStyle = `rgba(235, 231, 222, ${0.38 * vis})`;
  ctx.beginPath();
  for (let y = 10; y < h - 54; y += 10) {
    const len = y % 90 === 0 ? 11 : y % 30 === 0 ? 6 : 3;
    ctx.moveTo(mx, y);
    ctx.lineTo(mx + len, y);
  }
  ctx.stroke();

  if (blend > 0.05) {
    ctx.strokeStyle = `rgba(235, 231, 222, ${0.045 * blend})`;
    ctx.beginPath();
    for (const tr of HERO_TRACKS) {
      const ty = h * tr.ratio;
      ctx.moveTo(mx, ty);
      ctx.lineTo(w, ty);
    }
    ctx.stroke();
  }
}

export interface MurmurationState {
  w: number;
  h: number;
  mx: number;
  blend: number;
  particles: Particle[];
  callouts: { trackIdx: number; offset: number }[];
}

export function stepMurmuration(ctx: CanvasRenderingContext2D, st: MurmurationState, mode: LensMode, t: number) {
  const { w, h, mx, particles, callouts } = st;
  if (w <= 0 || h <= 0) return;
  st.blend += ((mode === "edge" ? 1 : 0) - st.blend) * 0.1;
  const blend = st.blend;

  ctx.clearRect(0, 0, w, h);
  drawMeridian(ctx, w, h, mx, blend);

  for (const p of particles) {
    const tr = HERO_TRACKS[p.trackIdx];
    if (p.x < mx) {
      const ang = Math.sin(p.x * 0.0067 + t * 0.55) * 0.85 + Math.cos(p.y * 0.013 - t * 0.42) * 0.65;
      p.vy += (Math.sin(ang + p.phase * 0.04) * 1.15 - p.vy) * 0.07;
      const rib = h * (0.48 + 0.19 * Math.sin(p.x * 0.0045 - t * 0.65 + (p.trackIdx % 3) * 0.9));
      p.vy += (rib - p.y) * 0.0022;
      p.vx = 1 + 0.45 * Math.cos(ang);
      p.x += p.vx;
      p.y += p.vy;
      p.crossed = false;
    } else {
      if (!p.crossed) { p.crossed = true; p.flash = 1; }
      if (blend > 0.18) {
        p.y += (h * tr.ratio - p.y) * (0.14 * blend);
        p.vy *= 0.82;
        p.vx += (1.55 - p.vx) * 0.06;
      } else p.y += p.vy * 0.65;
      p.x += p.vx;
    }
    p.flash *= 0.9;
    if (p.x > w + 24 || p.y < 10 || p.y > h - 20) reset(p, w, h, mx, false);

    const isHuman = p.band === 2;
    const alpha = p.alpha * (isHuman ? 1 : 0.06 + 0.94 * blend);
    if (alpha < 0.03) continue;

    ctx.fillStyle = p.x < mx
      ? `rgba(${isHuman ? "175, 196, 218" : "180, 188, 198"}, ${alpha * 0.62})`
      : `rgba(${tr.rgb}, ${Math.min(0.95, alpha + p.flash * 0.35)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size + p.flash * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  if (blend > 0.2 && w >= 960) {
    ctx.font = "500 12px ui-monospace, SFMono-Regular, Menlo, monospace";
    const span = Math.max(120, w - mx - 200);
    for (const c of callouts) {
      c.offset = (c.offset + 0.72) % span;
      const x = mx + 26 + c.offset;
      const tr = HERO_TRACKS[c.trackIdx];
      const y = h * tr.ratio - 10;
      const a = Math.max(0, Math.min(c.offset / 48, (span - c.offset) / 72, 1)) * 0.75 * blend;
      ctx.fillStyle = `rgba(${tr.rgb}, ${a})`;
      ctx.fillRect(x - 10, y - 3.5, 5, 1);
      ctx.fillText(tr.label, x, y);
    }
  }
}
