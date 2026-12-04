import { choreographyWeights, HERO_TRACKS, PINNED_CALLOUT_TRACKS, type ChoreographyMode } from "../domain/hero-lens";

export interface Particle {
  band: number; trackIdx: number;
  x: number; y: number; vx: number; vy: number;
  size: number; phase: number; alpha: number;
  crossed: boolean; flash: number;
}

export interface MurmurationState {
  w: number; h: number; mx: number; blend: number;
  weights?: number[];
  particles: Particle[];
  callouts: { trackIdx: number; offset: number }[];
}

const VERIFIED = [0, 1, 2, 6];
const CLAIMED = [3, 4];
const { sin, cos, max, min, random, floor, PI } = Math;

function reset(p: Particle, w: number, h: number, mx: number, init: boolean) {
  const r = random(), band = r < 0.54 ? 0 : r < 0.82 ? 1 : 2;
  p.band = band;
  p.trackIdx = band === 0 ? VERIFIED[floor(random() * 4)] : band === 1 ? CLAIMED[floor(random() * 2)] : 5;
  p.x = init ? random() * w : -random() * 140; p.crossed = p.x >= mx;
  p.y = p.crossed ? h * HERO_TRACKS[p.trackIdx].ratio : h * (0.14 + random() * 0.72);
  p.vx = p.crossed ? 1.55 : 0.85 + random() * 0.95; p.vy = p.crossed ? 0 : (random() - 0.5) * 0.6;
  p.size = band === 2 ? 1.2 + random() : 0.7 + random() * 1.3;
  p.phase = random() * PI * 2; p.alpha = 0.35 + random() * 0.52; p.flash = 0;
}

export const createParticles = (count: number, w: number, h: number, mx: number): Particle[] =>
  Array.from({ length: count }, () => { const p = {} as Particle; reset(p, w, h, mx, true); return p; });

export const createCallouts = () => PINNED_CALLOUT_TRACKS.map((trackIdx, i) => ({ trackIdx, offset: 42 + i * 115 }));

function drawMeridian(ctx: CanvasRenderingContext2D, w: number, h: number, mx: number, m: number) {
  const vis = 0.2 + 0.8 * m, ink = (a: number) => `rgba(235, 231, 222, ${a})`;
  ctx.fillStyle = ink(0.03 * vis); ctx.fillRect(mx - 6, 0, 12, h);
  ctx.strokeStyle = ink(0.42 * vis); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(mx, 0); ctx.lineTo(mx, h); ctx.stroke();
  ctx.strokeStyle = ink(0.38 * vis); ctx.beginPath();
  for (let y = 10; y < h - 54; y += 10) { ctx.moveTo(mx, y); ctx.lineTo(mx + (y % 90 === 0 ? 11 : y % 30 === 0 ? 6 : 3), y); }
  ctx.stroke();
  if (m <= 0.05) return;
  ctx.strokeStyle = ink(0.045 * m); ctx.beginPath();
  for (const tr of HERO_TRACKS) { ctx.moveTo(mx, h * tr.ratio); ctx.lineTo(w, h * tr.ratio); }
  ctx.stroke();
}

export function stepMurmuration(ctx: CanvasRenderingContext2D, st: MurmurationState, choreography: ChoreographyMode, t: number) {
  const { w, h, mx } = st;
  if (w <= 0 || h <= 0) return;

  const cw = choreographyWeights(choreography);
  const tgt = [cw.verifiedAlpha, cw.claimedAlpha, cw.humanAlpha, cw.meridianAlpha, cw.dissolveClaimed ? 1 : 0];
  const wt = (st.weights ??= [...tgt]);
  for (let i = 0; i < 5; i++) wt[i] += (tgt[i] - wt[i]) * 0.1;
  const [v, c, hu, m, d] = wt, bands = [v, c, hu];
  st.blend = m;

  ctx.clearRect(0, 0, w, h);
  drawMeridian(ctx, w, h, mx, m);

  for (const p of st.particles) {
    const tr = HERO_TRACKS[p.trackIdx];
    if (p.x < mx) {
      const ang = sin(p.x * 0.0067 + t * 0.55) * 0.85 + cos(p.y * 0.013 - t * 0.42) * 0.65;
      p.vy += (sin(ang + p.phase * 0.04) * 1.15 - p.vy) * 0.07;
      p.vy += (h * (0.48 + 0.19 * sin(p.x * 0.0045 - t * 0.65 + (p.trackIdx % 3) * 0.9)) - p.y) * 0.0022;
      p.vx = 1 + 0.45 * cos(ang); p.x += p.vx; p.y += p.vy; p.crossed = false;
    } else {
      if (!p.crossed) { p.crossed = true; p.flash = 1; }
      p.y += (h * tr.ratio - p.y) * 0.14 * m * (p.band === 1 ? 1 - d * 0.55 : 1);
      p.vy *= 0.82; p.vx += (1.55 - p.vx) * 0.06; p.x += p.vx;
    }
    p.flash *= 0.9;
    if (p.x > w + 24 || p.y < 10 || p.y > h - 20) reset(p, w, h, mx, false);

    const isC = p.band === 1, past = p.x >= mx, bw = bands[p.band];
    const q = isC && past ? max(0, 1 - (p.x - mx) / 76) : 1, dq = d * (1 - q);
    const ew = !past ? 0.35 + 0.65 * (isC ? max(bw, d * 0.55) : bw) : isC ? bw * (1 - d) + (0.28 + bw * 1.4) * q * d : bw;
    const a = p.alpha * ew;
    if (a < 0.025) continue;

    const fl = p.flash * 0.35 * (isC ? 1 - dq : 1);
    const r = max(0.25, p.size * (isC && past ? 1 - dq * 0.65 : 1) + p.flash * 0.9 * q);
    ctx.fillStyle = `rgba(${!past ? (p.band === 2 ? "175,196,218" : "180,188,198") : tr.rgb}, ${!past ? a * 0.62 : min(0.95, a + fl)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, PI * 2); ctx.fill();
  }

  if (m <= 0.2 || w < 960) return;
  ctx.font = "500 12px ui-monospace, SFMono-Regular, Menlo, monospace";
  const span = max(120, w - mx - 200), bMap = { verified: v, claimed: c, human: hu };
  for (const co of st.callouts) {
    co.offset = (co.offset + 0.72) % span;
    const x = mx + 26 + co.offset, tr = HERO_TRACKS[co.trackIdx], y = h * tr.ratio - 10;
    const a = max(0, min(co.offset / 48, (span - co.offset) / 72, 1)) * 0.78 * m * bMap[tr.band];
    if (a < 0.02) continue;
    ctx.fillStyle = `rgba(${tr.rgb}, ${a})`; ctx.fillRect(x - 10, y - 3.5, 5, 1); ctx.fillText(tr.label, x, y);
  }
}
