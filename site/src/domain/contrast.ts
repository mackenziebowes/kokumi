export interface OklchColor {
  l: number;
  c: number;
  h: number;
  alpha: number;
}

export type LinearRgb = readonly [number, number, number];

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function parseUnit(token: string): number {
  const trimmed = token.trim();
  if (trimmed.endsWith("%")) {
    const num = Number.parseFloat(trimmed.slice(0, -1));
    if (!Number.isFinite(num)) throw new Error(`Invalid percentage: ${token}`);
    return num / 100;
  }
  const num = Number.parseFloat(trimmed);
  if (!Number.isFinite(num)) throw new Error(`Invalid number: ${token}`);
  return num;
}

export function parseOklch(raw: string): OklchColor {
  const match = raw.trim().match(/^oklch\(\s*([^)]+)\s*\)$/i);
  if (!match) throw new Error(`Invalid oklch color: ${raw}`);

  const [coordsPart, alphaPart] = match[1].split("/");
  const parts = coordsPart.trim().split(/\s+/);
  if (parts.length !== 3) throw new Error(`Expected 3 oklch coordinates in: ${raw}`);

  const l = parseUnit(parts[0]);
  const c = Number.parseFloat(parts[1]);
  const h = Number.parseFloat(parts[2]);
  if (!Number.isFinite(c) || !Number.isFinite(h)) {
    throw new Error(`Invalid chroma/hue in: ${raw}`);
  }

  const alpha = alphaPart !== undefined ? clamp01(parseUnit(alphaPart)) : 1;
  return { l, c, h, alpha };
}

export function oklchToLinearRgb(l: number, c: number, h: number): LinearRgb {
  const rad = (h * Math.PI) / 180;
  const a = c * Math.cos(rad);
  const b = c * Math.sin(rad);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.2914855480 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const r = clamp01(4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3);
  const g = clamp01(-1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3);
  const bl = clamp01(-0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3);

  return [r, g, bl];
}

export function compositeOver(fg: LinearRgb, bg: LinearRgb, alpha: number): LinearRgb {
  const a = clamp01(alpha);
  const inv = 1 - a;
  return [fg[0] * a + bg[0] * inv, fg[1] * a + bg[1] * inv, fg[2] * a + bg[2] * inv];
}

export function relativeLuminance([r, g, b]: LinearRgb): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(fgOklch: string, bgOklch: string): number {
  const fgParsed = parseOklch(fgOklch);
  const bgParsed = parseOklch(bgOklch);
  const bgRgb = oklchToLinearRgb(bgParsed.l, bgParsed.c, bgParsed.h);
  const fgRaw = oklchToLinearRgb(fgParsed.l, fgParsed.c, fgParsed.h);
  const fgRgb = fgParsed.alpha < 1 ? compositeOver(fgRaw, bgRgb, fgParsed.alpha) : fgRaw;
  const lFg = relativeLuminance(fgRgb);
  const lBg = relativeLuminance(bgRgb);
  return (Math.max(lFg, lBg) + 0.05) / (Math.min(lFg, lBg) + 0.05);
}

export function extractCssVars(css: string): Record<string, string> {
  const vars: Record<string, string> = {};
  const re = /(--[a-z0-9-]+)\s*:\s*((?:oklch|var)\([^)]+\))\s*;/gi;
  for (const match of css.matchAll(re)) {
    vars[match[1]] = match[2].trim();
  }
  return vars;
}

export function extractSurfaceVars(css: string, surface: string): Record<string, string> {
  const re = new RegExp(`\\[data-surface=["']${surface}["']\\]\\s*\\{([^}]*)\\}`);
  const match = css.match(re);
  return match ? extractCssVars(match[1]) : {};
}

export function resolveCssVars(vars: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of Object.keys(vars)) {
    let val = vars[key];
    for (let i = 0; i < 8 && val?.startsWith("var("); i++) {
      const m = val.match(/^var\(\s*(--[a-z0-9-]+)\s*\)$/i);
      if (!m || !vars[m[1]]) break;
      val = vars[m[1]];
    }
    out[key] = val;
  }
  return out;
}
